import { Router } from "express"
import type Stripe from "stripe"
import { stripeClient } from "../client/stripeClient.js"
import { processPaymentEvent } from "../services/paymentEvents.js"
import { env } from "../env.js"

export const stripeWebhookRouter = Router()

stripeWebhookRouter.post("/", async (req, res) => {
  if (!env.stripeWebhookSecret) {
    res.status(503).json({ error: "Stripe webhook is not configured" })
    return
  }

  const signature = req.get("stripe-signature")
  if (!signature) {
    res.status(400).json({ error: "Missing Stripe signature" })
    return
  }

  let event: Stripe.Event
  try {
    event = stripeClient.webhooks.constructEvent(req.body, signature, env.stripeWebhookSecret)
  } catch {
    res.status(400).json({ error: "Invalid Stripe signature" })
    return
  }

  try {
    const outcome = await processPaymentEvent(event)
    res.sendStatus(outcome === "invalid" ? 400 : 200)
  } catch (error) {
    console.error("Failed to process Stripe checkout event", event.id, error)
    res.sendStatus(500)
  }
})
