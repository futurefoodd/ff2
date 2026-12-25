import type { Buyer } from "./checkout.js"

declare module "express-serve-static-core" {
  interface Request {
    requestId: string
    user?: Buyer
  }
}
