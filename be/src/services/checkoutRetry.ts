import { retrieveStripeSession } from "../payments/stripeCheckout.js"
import type { ExistingCheckout, NewOrder } from "../types/checkout.js"
import { CheckoutConflict } from "./checkoutErrors.js"

export function validateCheckoutRetry(existingOrder: ExistingCheckout, newOrder: NewOrder): void {
  const { items, buyer, checkoutCodeId, addressId, quote } = newOrder
  if (
    (existingOrder.customer_id ?? undefined) !== buyer?.id ||
    existingOrder.customer_order_details?.address_id !== addressId ||
    (existingOrder.checkout_code_id ?? undefined) !== checkoutCodeId ||
    (existingOrder.credit_terms_days ?? null) !== quote.creditDays ||
    Math.round(Number(existingOrder.discount_total) * 100) !== quote.discount
  ) {
    throw new CheckoutConflict("Your checkout details changed. Please review your cart.")
  }
  const hasSameItems =
    existingOrder.order_items.length === items.length &&
    items.every((item) =>
      existingOrder.order_items.some(
        (storedItem) =>
          storedItem.product_id === item.product_id &&
          storedItem.quantity === item.quantity &&
          Number(storedItem.unit_price) === item.unit_price
      )
    )
  if (!hasSameItems || existingOrder.currency !== quote.currency) {
    throw new CheckoutConflict(
      "The items or prices changed. Review your cart before starting a new checkout."
    )
  }
}

export async function resumeStripeCheckout(
  existingOrder: ExistingCheckout,
  grandTotalMinor: number
): Promise<string> {
  if (
    existingOrder.status !== "pending" ||
    !["pending", "failed", "unpaid"].includes(existingOrder.payment_status)
  ) {
    throw new CheckoutConflict(
      "This checkout is closed. Check your order before starting another checkout."
    )
  }
  if (!existingOrder.stripe_checkout_session_id) {
    throw new Error("Checkout is still being created")
  }
  const session = await retrieveStripeSession(existingOrder.stripe_checkout_session_id)
  if (session.status !== "open" || session.payment_status !== "unpaid" || !session.url) {
    throw new CheckoutConflict(
      "This checkout is no longer open. Check your order before starting another checkout."
    )
  }
  if (
    session.metadata?.order_id !== existingOrder.id ||
    session.currency !== existingOrder.currency ||
    session.amount_total !== grandTotalMinor
  ) {
    throw new Error("Checkout does not match order")
  }
  return session.url
}
