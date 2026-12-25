import { useQuery } from "@tanstack/react-query"
import { useAuth } from "@/contexts/auth-context"
import { getCheckoutQuote, type QuoteRequest } from "@/services/checkout"
import type { CartItem } from "@/types/cart"

export function useCheckoutQuote(items: CartItem[], voucherCode?: string) {
  const { user, session } = useAuth()
  const request: QuoteRequest = {
    items: items.map(({ id, quantity }) => ({ productId: id, quantity })),
    voucherCode,
  }
  const query = useQuery({
    queryKey: ["checkout-quote", user?.id ?? "guest", request],
    enabled: items.length > 0,
    queryFn: ({ signal }) =>
      getCheckoutQuote(request, session?.access_token, signal),
    retry: false,
    gcTime: 0,
  })
  return { request, query, quote: query.isError ? undefined : query.data }
}
