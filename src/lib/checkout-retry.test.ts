import { afterEach, describe, expect, it } from "vitest"

import {
  clearCheckoutSnapshot,
  readCheckoutSnapshot,
  saveCheckoutSnapshot,
} from "./checkout-retry"

const item = { slug: "tea", quantity: 2 }
const cart = {
  items: [item, { ...item, slug: "coffee" }],
  deselectedSlugs: ["coffee"],
}

describe("checkout retry after leaving Stripe", () => {
  afterEach(() => sessionStorage.clear())

  it("restores the selection and reuses the key for an unchanged checkout", () => {
    const key = saveCheckoutSnapshot(cart)
    const restored = readCheckoutSnapshot()
    expect(restored).toEqual({ ...cart, key })
    expect(
      saveCheckoutSnapshot({ ...cart, items: [...cart.items].reverse() })
    ).toBe(key)
    expect(readCheckoutSnapshot("another-user")).toBeUndefined()
    clearCheckoutSnapshot()
    expect(saveCheckoutSnapshot(cart)).not.toBe(key)
  })

  it("preserves the address and discount only for the matching checkout", () => {
    const addressId = crypto.randomUUID()
    const voucherCode = "SAVE10"
    const original = saveCheckoutSnapshot(
      { ...cart, addressId, voucherCode },
      "buyer"
    )
    expect(
      saveCheckoutSnapshot({ ...cart, addressId, voucherCode }, "buyer")
    ).toBe(original)
    expect(readCheckoutSnapshot("buyer")).toMatchObject({
      addressId,
      voucherCode,
    })
    const changed = saveCheckoutSnapshot({ ...cart, addressId }, "buyer")
    expect(changed).not.toBe(original)
    expect(
      saveCheckoutSnapshot({ ...cart, addressId: crypto.randomUUID() }, "buyer")
    ).not.toBe(changed)
  })

  it("uses a new key when the selected items or quantities change", () => {
    const key = saveCheckoutSnapshot(cart)
    const changed = saveCheckoutSnapshot({ ...cart, deselectedSlugs: [] })
    expect(changed).not.toBe(key)
    expect(
      saveCheckoutSnapshot({
        items: [{ ...item, quantity: 3 }, cart.items[1]],
        deselectedSlugs: [],
      })
    ).not.toBe(changed)
  })
})
