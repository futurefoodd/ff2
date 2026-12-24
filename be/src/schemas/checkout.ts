import { z } from "zod"

const voucherCode = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[^*]+$/)
export const quoteSchema = z.strictObject({
  voucherCode: voucherCode.optional(),
  items: z
    .array(
      z.strictObject({
        productId: z.uuid().toLowerCase(),
        quantity: z.number().int().positive().max(999),
      })
    )
    .min(1)
    .max(100),
})
export const checkoutSchema = quoteSchema.extend({
  checkoutKey: z.uuid(),
  quoteId: z.string().length(64),
  addressId: z.uuid(),
})

export const checkoutStatusSchema = z.object({
  checkoutKey: z.uuid(),
  sessionId: z.string().min(1),
})
