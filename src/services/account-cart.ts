import { getSupabaseClient } from "@/lib/supabase"
import { mapProductSummary } from "@/services/products"
import type { CartItem, CartChange } from "@/types/cart"

export async function addAccountCartItems(
  userId: string,
  items: Pick<CartItem, "id" | "quantity">[],
  mergeId?: string
): Promise<void> {
  const { error } = await getSupabaseClient().rpc("add_cart_items", {
    p_user_id: userId,
    p_merge_id: mergeId,
    p_items: items.map(({ id, quantity }) => ({ product_id: id, quantity })),
  })
  if (error) throw error
}

export async function loadAccountCart(userId: string): Promise<CartItem[]> {
  const { data: cartRows, error } = await getSupabaseClient()
    .from("cart_items")
    .select("quantity,products!inner(*,product_images(*))")
    .eq("user_id", userId)
    .eq("products.is_active", true)
    .order("product_id")
  if (error) throw error
  return cartRows.map(({ quantity, products }) => ({
    ...mapProductSummary(products),
    quantity,
  }))
}

export async function applyAccountCartChange(
  userId: string,
  change: CartChange
): Promise<void> {
  const { quantity } = change
  if (change.type === "add") {
    return addAccountCartItems(userId, [{ id: change.product.id, quantity }])
  }
  const cart = getSupabaseClient().from("cart_items")
  const query = quantity > 0 ? cart.update({ quantity }) : cart.delete()
  const { error } = await query
    .eq("user_id", userId)
    .eq("product_id", change.productId)
    .select("product_id")
    .single()
  if (error) throw error
}
