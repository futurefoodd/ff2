import { findActiveCheckoutCode, type CheckoutCodeRow } from "../repositories/checkoutCodes.js"
import type { ValidatedCheckoutCode } from "../types/checkout.js"
import { CheckoutInputError } from "./checkoutErrors.js"

function isEligible(checkoutCode: CheckoutCodeRow, userId?: string): boolean {
  if (checkoutCode.user_id && checkoutCode.user_id !== userId) return false
  if (checkoutCode.expires_at && Date.parse(checkoutCode.expires_at) <= Date.now()) return false
  if (checkoutCode.type === "credit") {
    return !!userId && userId === checkoutCode.user_id && !!checkoutCode.credit_terms_days
  }
  return checkoutCode.discount_percentage > 0
}

export async function getValidCheckoutCode(
  code: string,
  userId?: string
): Promise<ValidatedCheckoutCode> {
  const checkoutCode = await findActiveCheckoutCode(code)
  if (
    !checkoutCode ||
    checkoutCode.code.toLowerCase() !== code.toLowerCase() ||
    !isEligible(checkoutCode, userId)
  ) {
    throw new CheckoutInputError("This voucher is invalid or no longer available.")
  }
  return {
    id: checkoutCode.id,
    discountPercent: Number(checkoutCode.discount_percentage),
    creditDays:
      checkoutCode.type === "credit" ? (checkoutCode.credit_terms_days ?? undefined) : undefined,
  }
}
