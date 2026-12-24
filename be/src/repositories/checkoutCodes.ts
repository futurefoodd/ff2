import { supabase } from "../client/supabaseClient.js"

export interface CheckoutCodeRow {
  id: string
  code: string
  type: "referral" | "credit"
  credit_terms_days: number | null
  discount_percentage: number
  expires_at: string | null
  user_id: string | null
}

export async function findActiveCheckoutCode(code: string): Promise<CheckoutCodeRow | null> {
  const { data: checkoutCode, error } = await supabase
    .from("checkout_codes")
    .select("id,code,type,credit_terms_days,discount_percentage,expires_at,user_id")
    .eq("is_active", true)
    .ilike("code", code.replace(/[\\%_]/g, "\\$&"))
    .maybeSingle<CheckoutCodeRow>()

  if (error) throw error
  return checkoutCode
}
