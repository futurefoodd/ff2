import { z } from "zod"

export const cartItemSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  image: z.object({ url: z.string(), alt: z.string() }).nullable(),
  quantity: z.number().int().positive().max(999),
})

export type CartItem = z.infer<typeof cartItemSchema>
export type CartProduct = Omit<CartItem, "quantity">
export type CartChange =
  | { type: "add"; product: CartProduct; quantity: number }
  | { type: "set"; productId: string; quantity: number }
