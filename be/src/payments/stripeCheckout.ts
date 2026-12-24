import type Stripe from "stripe"
import { stripeClient } from "../client/stripeClient.js"
import { env } from "../env.js"
import { CheckoutInputError } from "../services/checkoutErrors.js"
import { calculateDiscountMinor, lineSubtotalMinor } from "../services/checkoutPricing.js"
import type { OrderItem } from "../types/checkout.js"

// Split a line when the discounted amount is not divisible by the quantity.
// Cumulative rounding keeps the Stripe sum equal to the order total in sen.
export function buildStripeLineItems(items: OrderItem[], discountPercent: number) {
  let subtotalMinor = 0
  const lines = items.flatMap((item) => {
    const lineMinor = lineSubtotalMinor(item)
    const previousDiscountMinor = calculateDiscountMinor(subtotalMinor, discountPercent)
    subtotalMinor += lineMinor
    const netMinor =
      lineMinor - (calculateDiscountMinor(subtotalMinor, discountPercent) - previousDiscountMinor)
    const unitMinor = Math.floor(netMinor / item.quantity)
    const remainderMinor = netMinor % item.quantity
    const line = (quantity: number, unitAmount: number) => ({
      price_data: {
        currency: env.paymentCurrency,
        product_data: { name: item.product_name },
        unit_amount: unitAmount,
      },
      quantity,
    })
    return remainderMinor
      ? [line(item.quantity - remainderMinor, unitMinor), line(remainderMinor, unitMinor + 1)]
      : [line(item.quantity, unitMinor)]
  })
  if (lines.length > 100) throw new CheckoutInputError("Please check out with fewer products.")
  return lines
}

export function createStripeSession(
  orderId: string,
  lineItems: Stripe.Checkout.SessionCreateParams.LineItem[],
  buyerEmail?: string
): Promise<Stripe.Checkout.Session> {
  return stripeClient.checkout.sessions.create({
    line_items: lineItems,
    customer_email: buyerEmail,
    mode: "payment",
    payment_method_types: ["card", "fpx"],
    success_url: `${env.corsOrigin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.corsOrigin}/payment/cancel`,
    client_reference_id: orderId,
    metadata: { order_id: orderId },
    payment_intent_data: { metadata: { order_id: orderId } },
  })
}

export function retrieveStripeSession(sessionId: string): Promise<Stripe.Checkout.Session> {
  return stripeClient.checkout.sessions.retrieve(sessionId)
}

export async function findStripeSessionForIntent(
  intentId: string
): Promise<Stripe.Checkout.Session | undefined> {
  const { data: sessions } = await stripeClient.checkout.sessions.list({
    payment_intent: intentId,
    limit: 1,
  })
  return sessions[0]
}

export async function expireStripeSession(sessionId: string): Promise<void> {
  try {
    await stripeClient.checkout.sessions.expire(sessionId)
  } catch (error) {
    console.error("Failed to expire checkout session", sessionId, error)
  }
}
