import { afterEach, describe, expect, it, vi } from "vitest"

import {
  paymentKey,
  readCheckoutSnapshot,
  saveCheckoutSnapshot,
} from "@/lib/checkout-retry"
import { applyCartChange, finishCheckout, loadCart } from "@/services/cart"

const rpc = vi.hoisted(() => vi.fn())
vi.mock("@/lib/supabase", () => ({
  getSupabaseClient: () => ({
    rpc,
    from: () => ({
      select() {
        return this
      },
      eq() {
        return this
      },
      order: () => ({ data: [], error: null }),
    }),
  }),
}))

const tea = { id: crypto.randomUUID(), slug: "tea", name: "Tea", image: null }
const cake = { ...tea, id: crypto.randomUUID(), slug: "cake", name: "Cake" }

describe("cart ownership and payment", () => {
  afterEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    rpc.mockReset()
  })

  it("retains the guest cart after a failed sign-in merge and retries with the same receipt", async () => {
    await applyCartChange(undefined, { type: "add", product: tea, quantity: 2 })
    const userId = crypto.randomUUID()
    rpc
      .mockResolvedValueOnce({ error: new Error("network") })
      .mockResolvedValueOnce({ error: null })
    await expect(loadCart(userId)).rejects.toThrow("network")
    expect(await loadCart()).toEqual([{ ...tea, quantity: 2 }])
    await loadCart(userId)
    expect(rpc.mock.calls[0]).toEqual([
      "add_cart_items",
      {
        p_user_id: userId,
        p_merge_id: expect.any(String),
        p_items: [{ product_id: tea.id, quantity: 2 }],
      },
    ])
    expect(rpc.mock.calls[1]).toEqual(rpc.mock.calls[0])
    expect(await loadCart()).toEqual([])
    await loadCart(userId)
    expect(rpc).toHaveBeenCalledTimes(2)
  })

  it("keeps guest changes made while an account merge is in flight", async () => {
    await applyCartChange(undefined, { type: "add", product: tea, quantity: 2 })
    rpc.mockResolvedValueOnce({ error: null })
    const merging = loadCart(crypto.randomUUID())
    await applyCartChange(undefined, {
      type: "set",
      productId: tea.id,
      quantity: 3,
    })
    await merging
    expect(await loadCart()).toEqual([{ ...tea, quantity: 3 }])
  })

  it("keeps guest items and checkout keys separate from account payments", async () => {
    await applyCartChange(undefined, { type: "add", product: tea, quantity: 2 })
    const cart = { items: await loadCart(), deselectedSlugs: [] }
    const guestKey = saveCheckoutSnapshot(cart)
    const buyerKey = saveCheckoutSnapshot(cart, "buyer")
    finishCheckout(buyerKey, "buyer")
    expect(readCheckoutSnapshot()?.key).toBe(guestKey)
    expect(await loadCart()).toEqual(cart.items)
    expect(readCheckoutSnapshot("buyer")).toBeUndefined()
  })

  it("never saves a signed-in addition in guest storage", async () => {
    rpc.mockResolvedValueOnce({ error: null })
    const userId = crypto.randomUUID()
    await applyCartChange(userId, { type: "add", product: tea, quantity: 1 })
    expect(rpc).toHaveBeenCalledWith("add_cart_items", {
      p_user_id: userId,
      p_items: [{ product_id: tea.id, quantity: 1 }],
    })
    expect(await loadCart()).toEqual([])
  })

  it("removes only the selected guest quantities once for the matching checkout", async () => {
    await applyCartChange(undefined, { type: "add", product: tea, quantity: 2 })
    await applyCartChange(undefined, {
      type: "add",
      product: cake,
      quantity: 1,
    })
    const key = saveCheckoutSnapshot({
      items: await loadCart(),
      deselectedSlugs: ["cake"],
    })
    await applyCartChange(undefined, { type: "add", product: tea, quantity: 1 })
    finishCheckout(crypto.randomUUID())
    expect((await loadCart())[0].quantity).toBe(3)
    finishCheckout(key)
    expect(paymentKey()).toBe(key)
    expect(readCheckoutSnapshot()).toBeUndefined()
    finishCheckout(key)
    expect(await loadCart()).toEqual([
      { ...tea, quantity: 1 },
      { ...cake, quantity: 1 },
    ])
  })
})
