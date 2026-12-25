import axios from "axios"
import { env } from "@/config/env"

export interface QuoteRequest {
  items: { productId: string; quantity: number }[]
  voucherCode?: string
}

export interface CheckoutQuote {
  quoteId: string
  currency: string
  subtotal: number
  discount: number
  total: number
  dueNow: number
  percent: number
  creditDays: number | null
  lines: { productId: string; quantity: number; subtotal: number }[]
}

export interface CreditOrder {
  creditDays: number
  total: number
}

export type CheckoutResult = { url: string } | CreditOrder

interface CheckoutRequest extends QuoteRequest {
  checkoutKey: string
  quoteId: string
  addressId: string
}

async function post<T>(
  path: string,
  body: object,
  token?: string,
  signal?: AbortSignal
) {
  const { data: result } = await axios.post<T>(
    env.API_BASE_URL + "/stripe/" + path,
    body,
    {
      headers: token ? { Authorization: "Bearer " + token } : {},
      signal,
    }
  )
  return result
}

export function getCheckoutQuote(
  body: QuoteRequest,
  token?: string,
  signal?: AbortSignal
) {
  return post<CheckoutQuote>("checkout-quote", body, token, signal)
}

export function startCheckout(body: CheckoutRequest, token: string) {
  return post<CheckoutResult>("create-checkout-session", body, token)
}

export function getCheckoutStatus(
  checkoutKey: string,
  sessionId: string,
  token?: string
) {
  return post<{ paid: boolean; closed: boolean }>(
    "checkout-status",
    { checkoutKey, sessionId },
    token
  )
}

export function checkoutMessage(error: unknown) {
  if (
    axios.isAxiosError<{ error?: string }>(error) &&
    error.response?.data.error
  ) {
    return error.response.data.error
  }
  return "Could not contact checkout. Please try again."
}

export function isCheckoutConflict(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 409
}
