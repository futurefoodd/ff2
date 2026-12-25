import { z } from "zod"

const checkoutSchema = z.object({
  key: z.uuid(),
  addressId: z.uuid().optional(),
  voucherCode: z.string().min(1).optional(),
  deselectedSlugs: z.array(z.string()),
  items: z.array(
    z.object({
      slug: z.string(),
      quantity: z.number().int().positive(),
    })
  ),
})

export type CheckoutSnapshot = z.infer<typeof checkoutSchema>

function storageKey(userId?: string) {
  return `checkout:${userId ?? "guest"}`
}

export function readCheckoutSnapshot(
  userId?: string
): CheckoutSnapshot | undefined {
  try {
    const value = sessionStorage.getItem(storageKey(userId))
    if (value) return checkoutSchema.safeParse(JSON.parse(value)).data
  } catch {
    // Invalid or unavailable tab storage cannot restore a previous checkout.
  }
}

export function saveCheckoutSnapshot(
  cart: Omit<CheckoutSnapshot, "key">,
  userId?: string
): string {
  const previous = readCheckoutSnapshot(userId)
  const selection = ({
    items,
    deselectedSlugs,
  }: Omit<CheckoutSnapshot, "key">) =>
    items
      .filter((item) => !deselectedSlugs.includes(item.slug))
      .map((item) => [item.slug, item.quantity])
      .sort()

  const key =
    previous &&
    previous.addressId === cart.addressId &&
    previous.voucherCode === cart.voucherCode &&
    JSON.stringify(selection(previous)) === JSON.stringify(selection(cart))
      ? previous.key
      : crypto.randomUUID()
  const checkoutSnapshot = checkoutSchema.parse({ ...cart, key })
  sessionStorage.setItem(storageKey(userId), JSON.stringify(checkoutSnapshot))
  return key
}

export function clearCheckoutSnapshot(userId?: string) {
  try {
    sessionStorage.removeItem(storageKey(userId))
  } catch {
    // Cart cleanup must still work if the browser blocks access to storage.
  }
}

// Retain only the opaque key so reloading the return page can recheck payment
// without restoring a completed cart or reusing its key for a new order.
export function paymentKey(userId?: string) {
  try {
    return (
      readCheckoutSnapshot(userId)?.key ??
      sessionStorage.getItem(storageKey(userId) + ":paid") ??
      ""
    )
  } catch {
    return ""
  }
}

export function completeCheckout(key: string, userId?: string) {
  clearCheckoutSnapshot(userId)
  try {
    sessionStorage.setItem(storageKey(userId) + ":paid", key)
  } catch {
    // Confirmation succeeded even if the browser cannot retain a receipt.
  }
}
