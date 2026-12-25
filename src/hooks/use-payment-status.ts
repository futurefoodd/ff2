import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/contexts/auth-context"
import { paymentKey } from "@/lib/checkout-retry"
import { cartKey, finishCheckout } from "@/services/cart"
import { getCheckoutStatus } from "@/services/checkout"

export function usePaymentStatus() {
  const { user, session } = useAuth()
  const queryClient = useQueryClient()
  const [params] = useSearchParams()
  const sessionId = params.get("session_id") ?? ""
  const [checkoutKey] = useState(() => paymentKey(user?.id))
  const canCheckPayment = !!sessionId && !!checkoutKey
  const status = useQuery({
    queryKey: ["checkout-status", user?.id, checkoutKey, sessionId],
    enabled: canCheckPayment,
    queryFn: () =>
      getCheckoutStatus(checkoutKey, sessionId, session?.access_token),
    retry: 1,
    refetchInterval: ({ state }) =>
      state.data?.paid ||
      state.data?.closed ||
      state.error ||
      state.dataUpdateCount >= 30
        ? false
        : 2000,
  })
  const isPaid = !!status.data?.paid
  const isUnverified = !canCheckPayment || status.isError || status.data?.closed

  useEffect(() => {
    if (!isPaid) return
    finishCheckout(checkoutKey, user?.id)
    void queryClient.invalidateQueries({ queryKey: cartKey(user?.id) })
  }, [queryClient, checkoutKey, isPaid, user?.id])

  return {
    isPaid,
    isUnverified,
    canRetry: !isPaid && canCheckPayment && !status.data?.closed,
    isChecking: status.isFetching,
    checkAgain: () => void status.refetch(),
  }
}
