import { Router } from "express"
import { getAuth, optionalAuth } from "../middleware/auth.js"
import { checkoutSchema, checkoutStatusSchema, quoteSchema } from "../schemas/checkout.js"
import { getCheckoutQuote, getCheckoutStatus, placeOrResumeCheckout } from "../services/checkout.js"
import { CheckoutConflict, CheckoutInputError } from "../services/checkoutErrors.js"

export const checkoutRouter = Router()

checkoutRouter.post("/checkout-status", getAuth, async (req, res) => {
  const parsed = checkoutStatusSchema.safeParse(req.body)
  if (!parsed.success) return void res.sendStatus(400)
  const { checkoutKey, sessionId } = parsed.data
  const status = await getCheckoutStatus(checkoutKey, sessionId, req.user?.id)
  if (!status) return void res.sendStatus(404)
  res.json(status)
})

checkoutRouter.post("/checkout-quote", optionalAuth, async (req, res) => {
  const parsed = quoteSchema.safeParse(req.body)
  if (!parsed.success)
    return void res.status(400).json({ error: "Check your voucher and item quantities." })
  try {
    res.json(await getCheckoutQuote({ ...parsed.data, buyer: req.user }))
  } catch (error) {
    if (error instanceof CheckoutInputError) {
      res.status(400).json({ error: error.message })
      return
    }
    res.status(500).json({ error: "Unable to calculate totals. Try again." })
  }
})

checkoutRouter.post("/create-checkout-session", getAuth, async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid checkout details" })
    return
  }
  try {
    res.json(await placeOrResumeCheckout({ ...parsed.data, buyer: req.user }))
  } catch (error) {
    if (error instanceof CheckoutConflict || error instanceof CheckoutInputError) {
      res.status(error instanceof CheckoutConflict ? 409 : 400).json({ error: error.message })
      return
    }
    console.error("Error creating checkout session", req.requestId)
    res.status(500).json({ error: "Failed to create checkout session" })
  }
})
