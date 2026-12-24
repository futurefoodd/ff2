import { describe, expect, it, vi } from "vitest"
import { CheckoutInputError } from "../src/services/checkoutErrors.js"
import { getValidCheckoutCode } from "../src/services/checkoutCodes.js"

const maybeSingle = vi.hoisted(() => vi.fn())
vi.mock("../src/client/supabaseClient.js", () => ({
  supabase: {
    from: () => ({
      select() {
        return this
      },
      eq() {
        return this
      },
      ilike() {
        return this
      },
      maybeSingle,
    }),
  },
}))

const referral = {
  id: "discount",
  code: "SAVE",
  type: "referral",
  credit_terms_days: null,
  discount_percentage: 12.5,
  expires_at: null,
  user_id: null,
}
const credit = { ...referral, type: "credit", user_id: "buyer", credit_terms_days: 30 }

describe("checkout code eligibility", () => {
  it.each([
    ["unknown", null, undefined],
    ["different code", { ...referral, code: "OTHER" }, undefined],
    ["expired", { ...referral, expires_at: "2000-01-01T00:00:00Z" }, undefined],
    ["restricted referral", { ...referral, user_id: "buyer" }, "other"],
    ["guest credit", credit, undefined],
    ["another buyer's credit", credit, "other"],
    ["missing credit terms", { ...credit, credit_terms_days: null }, "buyer"],
  ] as const)("rejects %s", async (_, row, buyerId) => {
    maybeSingle.mockResolvedValueOnce({ data: row, error: null })
    await expect(getValidCheckoutCode("SAVE", buyerId)).rejects.toBeInstanceOf(CheckoutInputError)
  })

  it("allows a guest to apply a public code case-insensitively", async () => {
    maybeSingle.mockResolvedValueOnce({ data: referral, error: null })
    await expect(getValidCheckoutCode("save")).resolves.toMatchObject({
      id: "discount",
      discountPercent: 12.5,
    })
  })
})
