import { supabase } from "../client/supabaseClient.js"
import { CheckoutInputError } from "../services/checkoutErrors.js"
import type { ExistingCheckout, NewOrder, OrderItem, PaymentTransition } from "../types/checkout.js"

interface DeliveryDetails {
  full_name: string
  phone: string | null
  email: string
  address_id: string
}

interface InsertedOrder {
  id: string
  credit_terms_days: number | null
}

export async function findCheckout(key: string): Promise<ExistingCheckout | null> {
  const { data: existingOrder, error } = await supabase
    .from("orders")
    .select(
      `
      id, customer_id, currency, status, payment_status, stripe_checkout_session_id,
      checkout_code_id, credit_terms_days, payment_method, discount_total, customer_order_details(address_id),
      order_items(product_id, unit_price, quantity)
    `
    )
    .eq("checkout_key", key)
    .maybeSingle<ExistingCheckout>()

  if (error) throw error
  return existingOrder
}

async function deliveryDetails({
  buyer,
  addressId,
}: Pick<NewOrder, "buyer" | "addressId">): Promise<DeliveryDetails> {
  if (!buyer?.email) throw new CheckoutInputError("Sign in with an email to use a saved address.")

  const { data: address, error } = await supabase
    .from("addresses")
    .select("full_name, phone")
    .eq("id", addressId)
    .eq("user_id", buyer.id)
    .maybeSingle<{ full_name: string; phone: string | null }>()
  if (error) throw error
  if (!address) throw new CheckoutInputError("Select an address from your account.")
  return { ...address, email: buyer.email, address_id: addressId }
}

async function insertOrder({
  quote,
  checkoutKey,
  buyer,
  checkoutCodeId,
}: NewOrder): Promise<InsertedOrder> {
  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      currency: quote.currency,
      subtotal: quote.subtotal / 100,
      checkout_key: checkoutKey,
      customer_id: buyer?.id,
      checkout_code_id: checkoutCodeId,
      payment_method: quote.creditDays ? "credit" : undefined,
      discount_total: quote.discount / 100,
      grand_total: quote.total / 100,
    })
    .select("id, credit_terms_days")
    .single<InsertedOrder>()

  if (error) throw error
  return order
}

async function insertOrderItems(orderId: string, items: OrderItem[]): Promise<void> {
  const { error } = await supabase
    .from("order_items")
    .insert(items.map((item) => ({ ...item, order_id: orderId })))
  if (error) throw error
}

async function insertOrderDeliveryDetails(orderId: string, details: DeliveryDetails): Promise<void> {
  const { error } = await supabase
    .from("customer_order_details")
    .insert({ ...details, order_id: orderId })
  if (error) throw error
}

async function confirmCreditOrder(orderId: string): Promise<void> {
  const { error } = await supabase
    .from("orders")
    .update({ status: "confirmed", placed_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "pending")
    .select("id")
    .single()
  if (error) throw error
}

async function removeIncompleteOrder(orderId: string): Promise<void> {
  const { error } = await supabase
    .from("orders")
    .delete()
    .eq("id", orderId)
    .eq("status", "pending")
  if (error) console.error("Failed to remove incomplete order", orderId, error)
}

export async function createOrder(newOrder: NewOrder): Promise<string> {
  const { items, quote } = newOrder
  const details = await deliveryDetails(newOrder)
  const order = await insertOrder(newOrder)

  try {
    if (order.credit_terms_days !== quote.creditDays) {
      throw new CheckoutInputError("Credit terms changed. Please review your cart.")
    }
    await insertOrderItems(order.id, items)
    await insertOrderDeliveryDetails(order.id, details)
    if (quote.creditDays) await confirmCreditOrder(order.id)
  } catch (cause) {
    await removeIncompleteOrder(order.id)
    throw cause
  }

  return order.id
}

export async function linkCheckoutSession(orderId: string, sessionId: string): Promise<void> {
  const { error } = await supabase
    .from("orders")
    .update({ stripe_checkout_session_id: sessionId, payment_status: "pending" })
    .eq("id", orderId)
  if (error) throw error
}

export async function cancelFailedCheckout(orderId: string): Promise<void> {
  const { error } = await supabase
    .from("orders")
    .update({
      status: "cancelled",
      payment_status: "failed",
      cancellation_reason: "payment_failed",
    })
    .eq("id", orderId)
  if (error) console.error("Failed to mark checkout order as failed", orderId, error)
}

export async function applyPaymentTransition(transition: PaymentTransition): Promise<void> {
  const { error } = await supabase.rpc("apply_checkout_event", {
    p_order_id: transition.orderId,
    p_session_id: transition.sessionId,
    p_payment_intent_id: transition.paymentIntentId,
    p_event: transition.action,
    p_amount_total: transition.amountTotalMinor,
    p_currency: transition.currency,
  })
  if (error) throw error
}
