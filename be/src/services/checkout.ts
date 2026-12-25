import { env } from "../env.js"
import {
  buildStripeLineItems,
  createStripeSession,
  expireStripeSession,
} from "../payments/stripeCheckout.js"
import {
  cancelFailedCheckout,
  createOrder,
  findCheckout,
  linkCheckoutSession,
} from "../repositories/orders.js"
import { resolveCatalogOrderItems } from "../repositories/products.js"
import type {
  CheckoutQuote,
  CheckoutResult,
  CheckoutSubmission,
  NewOrder,
  QuoteRequest,
} from "../types/checkout.js"
import { getValidCheckoutCode } from "./checkoutCodes.js"
import { CheckoutConflict } from "./checkoutErrors.js"
import { calculateCheckoutPricing } from "./checkoutPricing.js"
import { resumeStripeCheckout, validateCheckoutRetry } from "./checkoutRetry.js"

async function resolveCheckout({ items, voucherCode, buyer }: QuoteRequest) {
  const orderItems = await resolveCatalogOrderItems(items)
  const validatedCheckoutCode = voucherCode
    ? await getValidCheckoutCode(voucherCode, buyer?.id)
    : undefined
  return {
    items: orderItems,
    checkoutCodeId: validatedCheckoutCode?.id,
    quote: calculateCheckoutPricing(orderItems, env.paymentCurrency, validatedCheckoutCode),
  }
}

export async function getCheckoutQuote(request: QuoteRequest): Promise<CheckoutQuote> {
  return (await resolveCheckout(request)).quote
}

export async function getCheckoutStatus(
  checkoutKey: string,
  sessionId: string,
  buyerId?: string
): Promise<{ paid: boolean; closed: boolean } | null> {
  const order = await findCheckout(checkoutKey)
  if (
    !order ||
    order.stripe_checkout_session_id !== sessionId ||
    (order.customer_id ?? undefined) !== buyerId
  )
    return null
  return { paid: order.payment_status === "paid", closed: order.status === "cancelled" }
}

export async function placeOrResumeCheckout(
  submission: CheckoutSubmission
): Promise<CheckoutResult> {
  const { checkoutKey, buyer, addressId, quoteId } = submission
  const newOrder: NewOrder = {
    checkoutKey,
    buyer,
    addressId,
    ...(await resolveCheckout(submission)),
  }
  const { quote } = newOrder
  if (quoteId !== quote.quoteId) {
    throw new CheckoutConflict(
      "Prices or terms changed. Review the updated total before continuing."
    )
  }

  const existingOrder = await findCheckout(checkoutKey)
  if (existingOrder) validateCheckoutRetry(existingOrder, newOrder)

  if (quote.creditDays) {
    if (!existingOrder) {
      await createOrder(newOrder)
    } else if (existingOrder.payment_method !== "credit" || existingOrder.status !== "confirmed") {
      throw new CheckoutConflict("Check the status of your credit order before trying again.")
    }
    return { creditDays: quote.creditDays, total: quote.total }
  }

  if (existingOrder) return { url: await resumeStripeCheckout(existingOrder, quote.total) }
  return startStripeCheckout(newOrder)
}

async function startStripeCheckout(order: NewOrder): Promise<{ url: string }> {
  const lineItems = buildStripeLineItems(order.items, order.quote.percent)
  const orderId = await createOrder(order)
  let sessionId: string | undefined
  try {
    const session = await createStripeSession(orderId, lineItems, order.buyer?.email)
    sessionId = session.id
    if (!session.url) throw new Error("Stripe did not return a checkout URL")
    await linkCheckoutSession(orderId, sessionId)
    return { url: session.url }
  } catch (error) {
    if (sessionId) await expireStripeSession(sessionId)
    await cancelFailedCheckout(orderId)
    throw error
  }
}
