import {
  completeCheckout,
  clearCheckoutSnapshot,
  readCheckoutSnapshot,
} from "@/lib/checkout-retry"
import {
  addAccountCartItems,
  applyAccountCartChange,
  loadAccountCart,
} from "@/services/account-cart"
import {
  applyGuestCartChange,
  readGuestCart,
  removePurchasedGuestItems,
  saveGuestCart,
} from "@/services/guest-cart"
import type { CartChange, CartItem } from "@/types/cart"

export const cartKey = (userId?: string) => ["cart", userId ?? "guest"] as const

export async function loadCart(userId?: string): Promise<CartItem[]> {
  const guestCart = readGuestCart()
  if (!userId) return guestCart?.items ?? []

  if (guestCart?.items.length) {
    await addAccountCartItems(userId, guestCart.items, guestCart.mergeId)
    // Another tab may have edited the guest cart during the merge.
    if (readGuestCart()?.mergeId === guestCart.mergeId) {
      saveGuestCart([])
      clearCheckoutSnapshot()
    }
  }
  return loadAccountCart(userId)
}

export async function applyCartChange(
  userId: string | undefined,
  change: CartChange
): Promise<void> {
  if (userId) return applyAccountCartChange(userId, change)
  applyGuestCartChange(change)
}

// Signed-in purchases are removed by the database when the order is confirmed.
export function finishCheckout(key: string, userId?: string): void {
  const checkoutSnapshot = readCheckoutSnapshot(userId)
  if (checkoutSnapshot?.key !== key) return
  if (!userId) removePurchasedGuestItems(checkoutSnapshot)
  completeCheckout(key, userId)
}
