import { supabase } from "../client/supabaseClient.js"
import { CheckoutInputError } from "../services/checkoutErrors.js"
import type { CheckoutItem, OrderItem } from "../types/checkout.js"

export async function resolveCatalogOrderItems(items: CheckoutItem[]): Promise<OrderItem[]> {
  const productIds = items.map((item) => item.productId)
  if (new Set(productIds).size !== productIds.length) {
    throw new CheckoutInputError("Duplicate products in checkout")
  }

  const { data: products, error } = await supabase
    .from("products")
    .select("id, name, price")
    .eq("is_active", true)
    .in("id", productIds)
    .returns<{ id: string; name: string; price: number }[]>()

  if (error) throw error
  const productsById = new Map(products.map((product) => [product.id, product]))
  return items.map((item) => {
    const product = productsById.get(item.productId)
    if (!product) throw new CheckoutInputError("An item is unavailable. Please review your cart.")
    return {
      product_id: product.id,
      product_name: product.name,
      unit_price: Number(product.price),
      quantity: item.quantity,
    }
  })
}
