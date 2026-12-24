import { z } from "zod"
import { cartItemSchema, type CartItem, type CartChange } from "@/types/cart"
import type { CheckoutSnapshot } from "@/lib/checkout-retry"

const guestKey = "cart:guest"
const guestCartSchema = z.object({
  mergeId: z.uuid(),
  items: z.array(cartItemSchema),
})
type GuestCart = z.infer<typeof guestCartSchema>

export function readGuestCart(): GuestCart | undefined {
  const value = localStorage.getItem(guestKey)
  if (!value) return
  try {
    return guestCartSchema.safeParse(JSON.parse(value)).data
  } catch {
    return
  }
}

export function saveGuestCart(items: CartItem[]) {
  if (!items.length) return localStorage.removeItem(guestKey)
  const cart = guestCartSchema.parse({ mergeId: crypto.randomUUID(), items })
  localStorage.setItem(guestKey, JSON.stringify(cart))
}

export function applyGuestCartChange(change: CartChange): void {
  const { quantity } = change
  const id = change.type === "add" ? change.product.id : change.productId
  const items = readGuestCart()?.items ?? []
  const current = items.find((item) => item.id === id)
  if (change.type === "add") {
    if (current) current.quantity += quantity
    else items.push({ ...change.product, quantity })
  } else if (current) current.quantity = quantity
  saveGuestCart(items.filter((item) => item.quantity > 0))
}

export function removePurchasedGuestItems(
  checkoutSnapshot: CheckoutSnapshot
): void {
  const remaining = (readGuestCart()?.items ?? []).map((item) => {
    const purchased = checkoutSnapshot.items.find(
      (line) => line.slug === item.slug
    )
    if (!purchased || checkoutSnapshot.deselectedSlugs.includes(item.slug))
      return item
    return { ...item, quantity: item.quantity - purchased.quantity }
  })
  saveGuestCart(remaining.filter((item) => item.quantity > 0))
}
