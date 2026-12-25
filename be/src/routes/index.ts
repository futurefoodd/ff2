import { Router } from "express"
import { checkoutRouter } from "./checkout.js"

export const apiRouter = Router()

apiRouter.get("/health", (_req, res) => res.json({ status: "ok" }))
apiRouter.use("/stripe", checkoutRouter)
