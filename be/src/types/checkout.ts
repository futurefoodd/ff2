import type { z } from "zod"
import type { checkoutSchema, quoteSchema } from "../schemas/checkout.js"

export interface Buyer {
  id: string
  email?: string
}

export type QuoteRequest = z.infer<typeof quoteSchema> & { buyer?: Buyer }
export type CheckoutSubmission = z.infer<typeof checkoutSchema> & { buyer?: Buyer }
export type CheckoutItem = QuoteRequest["items"][number]

export interface ValidatedCheckoutCode {
  id: string
  discountPercent: number
  creditDays?: number
}

// Monetary amounts in the API are in minor currency units.
export interface CheckoutQuote {
  currency: string
  subtotal: number
  discount: number
  total: number
  percent: number
  creditDays: number | null
  dueNow: number
  lines: (CheckoutItem & { subtotal: number })[]
  quoteId: string
}

export type CheckoutResult = { url: string } | { creditDays: number; total: number }

export interface OrderItem {
  product_id: string
  product_name: string
  unit_price: number
  quantity: number
}

export interface NewOrder {
  items: OrderItem[]
  checkoutKey: string
  buyer?: Buyer
  addressId: string
  checkoutCodeId?: string
  quote: CheckoutQuote
}

export interface ExistingCheckout {
  id: string
  customer_id: string | null
  customer_order_details: { address_id: string } | null
  checkout_code_id: string | null
  credit_terms_days: number | null
  payment_method: string | null
  discount_total: number
  currency: string
  status: string
  payment_status: string
  stripe_checkout_session_id: string | null
  order_items: Pick<OrderItem, "product_id" | "unit_price" | "quantity">[]
}

export interface PaymentTransition {
  orderId: string
  sessionId: string
  paymentIntentId: string | null
  action: "attempt_failed" | "paid" | "failed" | "expired"
  amountTotalMinor: number
  currency: string
}
