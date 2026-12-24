import { createHash } from "node:crypto"
import type { CheckoutQuote, OrderItem, ValidatedCheckoutCode } from "../types/checkout.js"
import { CheckoutInputError } from "./checkoutErrors.js"

export function lineSubtotalMinor(item: OrderItem): number {
  return Math.round(item.unit_price * 100) * item.quantity
}

export function calculateDiscountMinor(subtotalMinor: number, discountPercent: number): number {
  const basisPoints = BigInt(Math.round(discountPercent * 100))
  return Number((BigInt(subtotalMinor) * basisPoints + 5000n) / 10000n)
}

export function calculateCheckoutPricing(
  orderItems: OrderItem[],
  currency: string,
  validatedCheckoutCode?: ValidatedCheckoutCode
): CheckoutQuote {
  const lines = orderItems.map((item) => ({
    productId: item.product_id,
    quantity: item.quantity,
    subtotal: lineSubtotalMinor(item),
  }))
  const subtotalMinor = lines.reduce((sum, line) => sum + line.subtotal, 0)
  if (!Number.isSafeInteger(subtotalMinor) || subtotalMinor > 999999999999) {
    throw new CheckoutInputError("The order total is too large.")
  }

  const discountPercent = validatedCheckoutCode?.discountPercent ?? 0
  const creditDays = validatedCheckoutCode?.creditDays ?? null
  const discountMinor = calculateDiscountMinor(subtotalMinor, discountPercent)
  const grandTotalMinor = subtotalMinor - discountMinor
  // Keep field order stable so previously reviewed quotes retain their IDs.
  const amounts = {
    currency,
    subtotal: subtotalMinor,
    discount: discountMinor,
    total: grandTotalMinor,
    percent: discountPercent,
    creditDays,
    dueNow: creditDays ? 0 : grandTotalMinor,
    lines,
  }
  const quoteId = createHash("sha256")
    .update(JSON.stringify([amounts, validatedCheckoutCode?.id]))
    .digest("hex")
  return { ...amounts, quoteId }
}
