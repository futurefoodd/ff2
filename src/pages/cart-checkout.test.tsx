import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it, vi } from "vitest"

import { CartProvider } from "@/contexts/cart-context"
import {
  readCheckoutSnapshot,
  saveCheckoutSnapshot,
} from "@/lib/checkout-retry"
import { getDeliveryAddresses, type Address } from "@/services/addresses"
import { applyCartChange, loadCart } from "@/services/cart"
import {
  getCheckoutQuote,
  getCheckoutStatus,
  startCheckout,
} from "@/services/checkout"
import { CartPage } from "./cart-page"
import { PaymentSuccessPage } from "./payment-success-page"

const auth = vi.hoisted(() => ({ signedIn: false }))
vi.mock("@/contexts/auth-context", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/contexts/auth-context")>()),
  useAuth: () =>
    auth.signedIn
      ? { user: { id: "buyer" }, session: { access_token: "test-token" } }
      : { user: null, session: null },
}))
vi.mock("@/services/addresses", () => ({
  getDeliveryAddresses: vi.fn(),
  createDeliveryAddress: vi.fn(),
}))
vi.mock("@/services/checkout", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/checkout")>()),
  getCheckoutQuote: vi.fn(),
  startCheckout: vi.fn(),
  getCheckoutStatus: vi.fn(),
}))

const tea = { id: crypto.randomUUID(), slug: "tea", name: "Tea", image: null }
const cake = {
  id: crypto.randomUUID(),
  slug: "cake",
  name: "Cake",
  image: null,
}

const address: Address = {
  id: crypto.randomUUID(),
  user_id: "buyer",
  full_name: "Test Recipient",
  phone: "0123456789",
  address_line_1: "Test Street",
  address_line_2: null,
  city: "Kuala Lumpur",
  state: "Kuala Lumpur",
  postal_code: "50000",
  country_code: "MY",
  created_at: new Date().toISOString(),
}

async function fillCart() {
  await applyCartChange(undefined, { type: "add", product: tea, quantity: 2 })
  await applyCartChange(undefined, { type: "add", product: cake, quantity: 1 })
}

afterEach(() => {
  auth.signedIn = false
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  vi.resetAllMocks()
})

function renderCart() {
  vi.mocked(getCheckoutQuote).mockImplementation(
    async ({ items, voucherCode }) => {
      const lines = items.map((item) => ({
        ...item,
        subtotal: 1250 * item.quantity,
      }))
      const subtotal = lines.reduce((sum, line) => sum + line.subtotal, 0)
      const discount = voucherCode === "SAVE" ? 250 : 0
      const total = subtotal - discount
      return {
        quoteId: "quote-" + total,
        currency: "myr",
        subtotal,
        total,
        dueNow: total,
        creditDays: null,
        discount,
        percent: discount ? 10 : 0,
        lines,
      }
    }
  )
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <CartProvider>
          <CartPage />
        </CartProvider>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe("cart checkout", () => {
  it("prompts guests to sign in from both checkout buttons and the address selector", async () => {
    await fillCart()
    renderCart()
    const buttons = await screen.findAllByRole("button", {
      name: "Checkout (3)",
    })
    expect(buttons).toHaveLength(2)
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Show order details" })
      ).toHaveTextContent("RM 37.50")
    )
    const address = screen.getByRole("button", {
      name: /Select a delivery address/,
    })
    for (const trigger of [...buttons, address]) {
      fireEvent.click(trigger)
      const dialog = within(
        await screen.findByRole("dialog", {
          name: trigger === address ? "Delivery address" : "Checkout",
        })
      )
      expect(dialog.getByRole("link", { name: "Sign in" })).toHaveAttribute(
        "href",
        "/sign-in"
      )
      expect(
        dialog.getByRole("link", { name: "Create account" })
      ).toHaveAttribute("href", "/sign-up")
      fireEvent.click(dialog.getByRole("button", { name: "Close" }))
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    }
    expect(startCheckout).not.toHaveBeenCalled()
    expect(readCheckoutSnapshot()).toBeUndefined()
  })

  it("submits the signed-in buyer’s selected quote from either checkout button and keeps the key only for retryable failures", async () => {
    auth.signedIn = true
    await fillCart()
    vi.mocked(getDeliveryAddresses).mockResolvedValue([address])
    vi.mocked(startCheckout)
      .mockRejectedValueOnce(new Error("network"))
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: { status: 409, data: { error: "Prices changed" } },
      })
    renderCart()
    fireEvent.click(
      await screen.findByRole("button", { name: "Deselect Cake" })
    )
    await waitFor(() =>
      expect(screen.getByText(/^Total$/).parentElement).toHaveTextContent(
        "RM 25.00"
      )
    )
    const blockedButtons = screen.getAllByRole("button", {
      name: "Address required",
    })
    expect(blockedButtons).toHaveLength(2)
    for (const button of blockedButtons) {
      expect(button).toBeDisabled()
      fireEvent.click(button)
    }
    expect(startCheckout).not.toHaveBeenCalled()
    expect(readCheckoutSnapshot("buyer")).toBeUndefined()

    fireEvent.click(
      screen.getByRole("button", { name: /Select a delivery address/ })
    )
    fireEvent.click(
      await screen.findByRole("button", { name: /Test Recipient/ })
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    const [desktop, mobile] = screen.getAllByRole("button", {
      name: "Checkout (2)",
    })
    await waitFor(() => expect(desktop).toBeEnabled())
    expect(
      screen.getByRole("button", { name: "Show order details" })
    ).toHaveTextContent("RM 25.00")
    fireEvent.change(screen.getByLabelText("Voucher or credit code"), {
      target: { value: " SAVE " },
    })
    fireEvent.click(screen.getByRole("button", { name: "Apply" }))
    await screen.findByText("10% discount applied")
    fireEvent.click(screen.getByRole("button", { name: "Show order details" }))
    const totals = screen.getAllByText(/^Total$/)
    expect(totals).toHaveLength(2)
    for (const total of totals) {
      expect(total.parentElement).toHaveTextContent("RM 22.50")
    }
    fireEvent.click(desktop)
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not contact checkout"
    )
    const checkoutKey = readCheckoutSnapshot("buyer")?.key
    expect(checkoutKey).toBeDefined()
    await waitFor(() => expect(mobile).toBeEnabled())
    fireEvent.click(mobile)
    await screen.findByText("Prices changed")
    for (const attempt of [1, 2]) {
      expect(startCheckout).toHaveBeenNthCalledWith(
        attempt,
        expect.objectContaining({
          checkoutKey,
          addressId: address.id,
          voucherCode: "SAVE",
          quoteId: "quote-2250",
          items: [{ productId: tea.id, quantity: 2 }],
        }),
        "test-token"
      )
    }
    expect(readCheckoutSnapshot("buyer")).toBeUndefined()
  })

  it("requires a new selection when the previously selected address is unavailable", async () => {
    auth.signedIn = true
    await fillCart()
    saveCheckoutSnapshot(
      {
        items: await loadCart(),
        deselectedSlugs: [],
        addressId: crypto.randomUUID(),
      },
      "buyer"
    )
    vi.mocked(getDeliveryAddresses).mockResolvedValue([address])
    renderCart()

    fireEvent.click(
      await screen.findByRole("button", { name: /Select a delivery address/ })
    )
    const savedAddress = await screen.findByRole("button", {
      name: /Test Recipient/,
    })
    expect(savedAddress).toHaveAttribute("aria-pressed", "false")
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    const buttons = screen.getAllByRole("button", { name: "Address required" })
    expect(buttons).toHaveLength(2)
    for (const button of buttons) expect(button).toBeDisabled()
    expect(startCheckout).not.toHaveBeenCalled()
  })

  it("waits for verified payment before removing purchased guest items", async () => {
    await fillCart()
    const key = saveCheckoutSnapshot({
      items: await loadCart(),
      deselectedSlugs: ["cake"],
    })
    vi.mocked(getCheckoutStatus)
      .mockResolvedValueOnce({ paid: false, closed: false })
      .mockResolvedValueOnce({ paid: true, closed: false })
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={["/payment/success?session_id=cs_test"]}>
          <PaymentSuccessPage />
        </MemoryRouter>
      </QueryClientProvider>
    )
    const retry = await screen.findByRole("button", { name: "Check again" })
    await waitFor(() => expect(retry).toBeEnabled())
    expect(getCheckoutStatus).toHaveBeenCalledWith(key, "cs_test", undefined)
    expect(await loadCart()).toHaveLength(2)
    fireEvent.click(retry)
    await screen.findByText("Payment successful")
    await waitFor(() => expect(readCheckoutSnapshot()).toBeUndefined())
    expect(await loadCart()).toEqual([{ ...cake, quantity: 1 }])
  })
})
