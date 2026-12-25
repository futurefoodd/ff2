import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  resolveCatalogOrderItems: vi.fn(),
  createOrder: vi.fn(),
  findCheckout: vi.fn(),
  getValidCheckoutCode: vi.fn(),
  retrieveSession: vi.fn(),
  createSession: vi.fn(),
  expireSession: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
}))

vi.mock("../src/repositories/products.js", () => ({
  resolveCatalogOrderItems: mocks.resolveCatalogOrderItems,
}))
vi.mock("../src/repositories/orders.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/repositories/orders.js")>()),
  createOrder: mocks.createOrder,
  findCheckout: mocks.findCheckout,
}))
vi.mock("../src/services/checkoutCodes.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/services/checkoutCodes.js")>()),
  getValidCheckoutCode: mocks.getValidCheckoutCode,
}))
vi.mock("../src/client/stripeClient.js", () => ({
  stripeClient: {
    checkout: {
      sessions: {
        create: mocks.createSession,
        expire: mocks.expireSession,
        retrieve: mocks.retrieveSession,
      },
    },
  },
}))
vi.mock("../src/client/supabaseClient.js", () => ({
  supabase: { from: () => ({ update: mocks.update }) },
}))
vi.mock("../src/env.js", () => ({
  env: { paymentCurrency: "myr", corsOrigin: "http://localhost:5173" },
}))

import { buildStripeLineItems } from "../src/payments/stripeCheckout.js"
import { checkoutSchema } from "../src/schemas/checkout.js"
import {
  getCheckoutQuote,
  getCheckoutStatus,
  placeOrResumeCheckout,
} from "../src/services/checkout.js"
import { calculateCheckoutPricing } from "../src/services/checkoutPricing.js"

const catalogItems = [
  { product_id: "product", product_name: "Product", unit_price: 150, quantity: 2 },
]
const submission = {
  items: [{ productId: "product", quantity: 2 }],
  buyer: { id: "buyer" },
  addressId: crypto.randomUUID(),
  checkoutKey: crypto.randomUUID(),
  quoteId: calculateCheckoutPricing(catalogItems, "myr").quoteId,
}

describe("checkout order creation", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.resolveCatalogOrderItems.mockResolvedValue(catalogItems)
    mocks.findCheckout.mockResolvedValue(null)
    mocks.createOrder.mockResolvedValue("order-id")
    mocks.createSession.mockResolvedValue({ id: "cs_test", url: "https://checkout.stripe.test" })
    mocks.update.mockReturnValue({ eq: mocks.eq })
    mocks.eq.mockResolvedValue({ error: null })
  })

  it("requires a delivery address on a checkout submission", () => {
    const { checkoutKey, quoteId, addressId } = submission
    const details = {
      checkoutKey,
      quoteId,
      items: [{ productId: crypto.randomUUID(), quantity: 2 }],
    }
    expect(checkoutSchema.safeParse({ ...details, addressId }).success).toBe(true)
    expect(checkoutSchema.safeParse(details).success).toBe(false)
  })

  it("links the session and charges the catalog price", async () => {
    expect(await placeOrResumeCheckout(submission)).toEqual({ url: "https://checkout.stripe.test" })
    expect(mocks.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        items: catalogItems,
        quote: expect.objectContaining({ currency: "myr", discount: 0 }),
      })
    )
    expect(mocks.createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        client_reference_id: "order-id",
        metadata: { order_id: "order-id" },
        payment_intent_data: { metadata: { order_id: "order-id" } },
        line_items: [
          expect.objectContaining({
            price_data: expect.objectContaining({ unit_amount: 15000 }),
            quantity: 2,
          }),
        ],
      })
    )
    expect(mocks.update).toHaveBeenCalledWith({
      stripe_checkout_session_id: "cs_test",
      payment_status: "pending",
    })
  })

  it("uses the verified voucher for the same database and Stripe total", async () => {
    const code = { id: "discount", discountPercent: 10 }
    mocks.getValidCheckoutCode.mockResolvedValueOnce(code)
    await placeOrResumeCheckout({
      ...submission,
      quoteId: calculateCheckoutPricing(catalogItems, "myr", code).quoteId,
      buyer: { id: "buyer" },
      addressId: "home",
      voucherCode: "SAVE10",
    })
    expect(mocks.getValidCheckoutCode).toHaveBeenCalledWith("SAVE10", "buyer")
    expect(mocks.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        buyer: { id: "buyer" },
        addressId: "home",
        checkoutCodeId: "discount",
        quote: expect.objectContaining({ discount: 3000, total: 27000 }),
      })
    )
    expect(mocks.createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [
          expect.objectContaining({
            price_data: expect.objectContaining({ unit_amount: 13500 }),
            quantity: 2,
          }),
        ],
      })
    )
  })

  it("rejects a price change after quoting before creating an order", async () => {
    const items = [{ productId: "product", quantity: 2 }]
    const initial = await getCheckoutQuote({ items })
    expect(initial).toMatchObject({ subtotal: 30000, total: 30000, dueNow: 30000 })
    mocks.resolveCatalogOrderItems.mockResolvedValueOnce([
      { product_id: "product", unit_price: 151, quantity: 2 },
    ])
    await expect(
      placeOrResumeCheckout({ ...submission, quoteId: initial.quoteId })
    ).rejects.toThrow("Prices or terms changed")
    expect(mocks.createOrder).not.toHaveBeenCalled()
    expect(mocks.createSession).not.toHaveBeenCalled()
  })

  it("quotes discounted credit without charging now and safely resumes a confirmed order", async () => {
    const items = [{ productId: "product", quantity: 2 }]
    const creditRequest = { buyer: { id: "buyer" }, voucherCode: "TERMS" }
    mocks.getValidCheckoutCode.mockResolvedValue({
      id: "terms",
      discountPercent: 10,
      creditDays: 30,
    })
    const quote = await getCheckoutQuote({ items, ...creditRequest })
    expect(quote).toMatchObject({
      subtotal: 30000,
      discount: 3000,
      total: 27000,
      dueNow: 0,
      creditDays: 30,
    })
    mocks.findCheckout.mockResolvedValueOnce(null).mockResolvedValueOnce({
      customer_id: "buyer",
      customer_order_details: { address_id: submission.addressId },
      payment_method: "credit",
      status: "confirmed",
      credit_terms_days: 30,
      checkout_code_id: "terms",
      discount_total: 30,
      currency: "myr",
      order_items: [{ product_id: "product", unit_price: 150, quantity: 2 }],
    })
    for (let attempt = 0; attempt < 2; attempt++) {
      expect(
        await placeOrResumeCheckout({ ...submission, ...creditRequest, quoteId: quote.quoteId })
      ).toEqual({ creditDays: 30, total: 27000 })
    }
    expect(mocks.createOrder).toHaveBeenCalledTimes(1)
    expect(mocks.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ buyer: creditRequest.buyer, quote })
    )
    expect(mocks.createSession).not.toHaveBeenCalled()
  })

  it("rounds half a sen once across the quote and Stripe lines", async () => {
    const orderItems = [
      { product_id: "a", product_name: "Tea", unit_price: 1.0, quantity: 2 },
      { product_id: "b", product_name: "Cake", unit_price: 1.0, quantity: 1 },
    ]
    mocks.resolveCatalogOrderItems.mockResolvedValueOnce(orderItems)
    mocks.getValidCheckoutCode.mockResolvedValueOnce({ id: "fraction", discountPercent: 12.5 })
    const items = orderItems.map((item) => ({
      productId: item.product_id,
      quantity: item.quantity,
    }))
    const quote = await getCheckoutQuote({ items, voucherCode: "FRACTION" })
    expect(quote).toMatchObject({ subtotal: 300, discount: 38, total: 262, dueNow: 262 })
    const lines = buildStripeLineItems(orderItems, quote.percent)
    expect(lines.reduce((sum, line) => sum + line.quantity * line.price_data.unit_amount, 0)).toBe(
      quote.total
    )
  })

  it("allocates a fractional sen discount without changing item quantities", () => {
    const lines = buildStripeLineItems(
      [
        { product_id: "a", product_name: "A", unit_price: 10.03, quantity: 3 },
        { product_id: "b", product_name: "B", unit_price: 5.01, quantity: 2 },
      ],
      10
    )
    expect(lines.reduce((sum, line) => sum + line.quantity, 0)).toBe(5)
    expect(lines.reduce((sum, line) => sum + line.quantity * line.price_data.unit_amount, 0)).toBe(
      3610
    )
  })

  describe("checkout retries", () => {
    const key = submission.checkoutKey
    beforeEach(() => {
      mocks.findCheckout.mockResolvedValue({
        id: "order-id",
        customer_id: submission.buyer.id,
        customer_order_details: { address_id: submission.addressId },
        status: "pending",
        payment_status: "failed",
        currency: "myr",
        stripe_checkout_session_id: "cs_original",
        discount_total: 0,
        order_items: [{ product_id: "product", unit_price: 150, quantity: 2 }],
      })
      mocks.retrieveSession.mockResolvedValue({
        id: "cs_original",
        metadata: { order_id: "order-id" },
        currency: "myr",
        amount_total: 30000,
        status: "open",
        payment_status: "unpaid",
        url: "https://checkout.stripe.test/original",
      })
    })

    it("saves the browser key on the first checkout", async () => {
      mocks.findCheckout.mockResolvedValueOnce(null)
      await placeOrResumeCheckout(submission)
      expect(mocks.findCheckout).toHaveBeenCalledWith(key)
      expect(mocks.createOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          checkoutKey: key,
          quote: expect.objectContaining({ discount: 0 }),
        })
      )
    })

    it("resumes the same Stripe session without inserting an order", async () => {
      expect(await placeOrResumeCheckout(submission)).toEqual({
        url: "https://checkout.stripe.test/original",
      })
      expect(mocks.retrieveSession).toHaveBeenCalledWith("cs_original")
      expect(mocks.createOrder).not.toHaveBeenCalled()
      expect(mocks.createSession).not.toHaveBeenCalled()
      expect(mocks.update).not.toHaveBeenCalled()
    })

    it("does not create another order if Stripe cannot verify the current session", async () => {
      mocks.retrieveSession.mockRejectedValueOnce(new Error("Stripe unavailable"))
      await expect(placeOrResumeCheckout(submission)).rejects.toThrow("Stripe unavailable")
      expect(mocks.createOrder).not.toHaveBeenCalled()
      expect(mocks.update).not.toHaveBeenCalled()
    })

    it("does not return a session for a different buyer or address", async () => {
      await expect(
        placeOrResumeCheckout({ ...submission, buyer: { id: "other" }, addressId: "different" })
      ).rejects.toThrow("checkout details changed")
      expect(mocks.retrieveSession).not.toHaveBeenCalled()
    })

    it("rejects different items even at the same total", async () => {
      const changedItems = [{ ...catalogItems[0], product_id: "other" }]
      mocks.resolveCatalogOrderItems.mockResolvedValue(changedItems)
      await expect(
        placeOrResumeCheckout({
          ...submission,
          items: [{ productId: "other", quantity: 2 }],
          quoteId: calculateCheckoutPricing(changedItems, "myr").quoteId,
        })
      ).rejects.toThrow("items or prices changed")
      expect(mocks.retrieveSession).not.toHaveBeenCalled()
      expect(mocks.createOrder).not.toHaveBeenCalled()
    })

    it.each(["complete", "expired"])("does not silently replace a %s session", async (status) => {
      mocks.retrieveSession.mockResolvedValue({ status, url: null })
      await expect(placeOrResumeCheckout(submission)).rejects.toThrow()
      expect(mocks.createOrder).not.toHaveBeenCalled()
      expect(mocks.createSession).not.toHaveBeenCalled()
    })
  })

  it("expires a session and marks the order failed if linking fails", async () => {
    mocks.eq
      .mockResolvedValueOnce({ error: new Error("database unavailable") })
      .mockResolvedValueOnce({ error: null })
    await expect(placeOrResumeCheckout(submission)).rejects.toThrow("database unavailable")
    expect(mocks.expireSession).toHaveBeenCalledWith("cs_test")
    expect(mocks.update).toHaveBeenLastCalledWith({
      status: "cancelled",
      payment_status: "failed",
      cancellation_reason: "payment_failed",
    })
  })

  it("does not create a Stripe session if the order fails", async () => {
    mocks.createOrder.mockRejectedValue(new Error("database unavailable"))
    await expect(placeOrResumeCheckout(submission)).rejects.toThrow("database unavailable")
    expect(mocks.createSession).not.toHaveBeenCalled()
  })
})

describe("payment status ownership", () => {
  it("requires the session and buyer to match the saved order", async () => {
    mocks.findCheckout.mockResolvedValue({
      customer_id: "buyer",
      stripe_checkout_session_id: "cs_original",
      payment_status: "paid",
      status: "confirmed",
    })
    await expect(getCheckoutStatus("key", "cs_original")).resolves.toBeNull()
    await expect(getCheckoutStatus("key", "cs_original", "other")).resolves.toBeNull()
    await expect(getCheckoutStatus("key", "cs_other", "buyer")).resolves.toBeNull()
    await expect(getCheckoutStatus("key", "cs_original", "buyer")).resolves.toEqual({
      paid: true,
      closed: false,
    })
  })

  it("allows a guest to check their own expired session", async () => {
    mocks.findCheckout.mockResolvedValue({
      customer_id: null,
      stripe_checkout_session_id: "cs_expired",
      payment_status: "unpaid",
      status: "cancelled",
    })
    await expect(getCheckoutStatus("key", "cs_expired")).resolves.toEqual({
      paid: false,
      closed: true,
    })
  })
})
