import { Router } from "express"
import type { Request, Response } from "express"
import { stripeClient } from "@client/stripeClient.js"
import { env } from "../env.js"
// import { HttpError } from "../middleware/errorHandler.js"

export const stripeRouter = Router()


interface CheckoutItem {
  product_name: string
  amount: number
  quantity?: number
}

interface CreateCheckoutSessionBody {
  items: CheckoutItem[]
}

stripeRouter.post(
  "/create-checkout-session",
  async (
    req: Request<unknown, unknown, CreateCheckoutSessionBody>,
    res: Response
  ) => {
    try {
      const { items } = req.body

      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: "items must be a non-empty array" })
        return
      }

      const line_items = items.map((item) => {
        if (!item.product_name || typeof item.amount !== "number" || item.amount <= 0) {
          throw new Error("Invalid item in checkout payload")
        }

        return {
          price_data: {
            currency: "myr",
            product_data: {
              name: item.product_name,
            },
            unit_amount: Math.round(item.amount * 100),
          },
          quantity: item.quantity,
        }
      })

      const session = await stripeClient.checkout.sessions.create({
        line_items,
        mode: "payment",
        success_url: `${env.corsOrigin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.corsOrigin}/payment/cancel`,
        // integration_identifier: "{{INTEGRATION_ID}}",
      })

      console.log("session url:", session.url)

      if (!session.url) {
        res.status(500).json({ error: "Stripe did not return a checkout URL" })
        return
      }

      res.json({ url: session.url })
    } catch (error) {
      console.error("Error creating checkout session:", error)
      res.status(500).json({ error: "Failed to create checkout session" })
    }
  }
)