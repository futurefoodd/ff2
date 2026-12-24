import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/contexts/auth-context"
import { useCartSelection } from "@/hooks/use-cart-selection"
import { useCheckoutQuote } from "@/hooks/use-checkout-quote"
import { useDeliveryAddresses } from "@/hooks/use-delivery-addresses"
import {
  clearCheckoutSnapshot,
  readCheckoutSnapshot,
  saveCheckoutSnapshot,
} from "@/lib/checkout-retry"
import { cartKey } from "@/services/cart"
import {
  type CheckoutQuote,
  checkoutMessage,
  isCheckoutConflict,
  startCheckout,
} from "@/services/checkout"
import type { CartItem } from "@/types/cart"

export type CheckoutControls = {
  quote?: CheckoutQuote
  isCheckoutDisabled: boolean
  needsDeliveryAddress: boolean
  selectedItemCount: number
  isSubmittingCheckout: boolean
  onCheckout: (() => void) | undefined
}

export function useCartCheckout(items: CartItem[], isSaving: boolean) {
  const { user, session } = useAuth()
  const queryClient = useQueryClient()
  const [checkoutSnapshot] = useState(() => readCheckoutSnapshot(user?.id))
  const [addressId, setAddressId] = useState(checkoutSnapshot?.addressId)
  const deliveryAddresses = useDeliveryAddresses(user?.id, items.length > 0)
  const selectedAddress = deliveryAddresses.addresses.data?.find(
    (address) => address.id === addressId
  )
  const token = session?.access_token
  const [appliedVoucherCode, setAppliedVoucherCode] = useState(
    checkoutSnapshot?.voucherCode
  )
  const [voucherInput, setVoucherInput] = useState(
    checkoutSnapshot?.voucherCode ?? ""
  )
  const selection = useCartSelection(items, checkoutSnapshot?.deselectedSlugs)
  const {
    quote,
    request,
    query: quoteQuery,
  } = useCheckoutQuote(selection.selectedItems, appliedVoucherCode)

  const checkout = useMutation({
    mutationFn: async (quoteId: string) => {
      if (!user || !token || !selectedAddress) {
        throw new Error("Sign in and select a delivery address to check out.")
      }
      const addressId = selectedAddress.id
      const checkoutKey = saveCheckoutSnapshot(
        {
          items,
          deselectedSlugs: selection.deselectedSlugs,
          addressId,
          voucherCode: appliedVoucherCode,
        },
        user.id
      )
      return startCheckout(
        { ...request, addressId, checkoutKey, quoteId },
        token
      )
    },
    onSuccess: async (result) => {
      if ("url" in result) {
        window.location.assign(result.url)
        return
      }
      clearCheckoutSnapshot(user?.id)
      await queryClient.invalidateQueries({ queryKey: cartKey(user?.id) })
    },
    onError: (error) => {
      if (isCheckoutConflict(error)) clearCheckoutSnapshot(user?.id)
      void quoteQuery.refetch()
    },
  })

  const isSubmittingCheckout = checkout.isPending
  const isFetchingQuote = quoteQuery.isFetching
  const needsDeliveryAddress = !!user && !selectedAddress
  const isCheckoutDisabled =
    isSubmittingCheckout ||
    isSaving ||
    !selection.selectedItemCount ||
    (!!user && (!token || needsDeliveryAddress || isFetchingQuote || !quote))

  function handleCheckout() {
    if (!isCheckoutDisabled && quote) checkout.mutate(quote.quoteId)
  }

  function selectAddress(id: string) {
    setAddressId(id)
    checkout.reset()
  }

  function applyVoucher() {
    if (
      !voucherInput.trim() ||
      !selection.selectedItemCount ||
      isSubmittingCheckout
    )
      return
    setAppliedVoucherCode(voucherInput.trim())
    checkout.reset()
  }

  function removeVoucher() {
    setAppliedVoucherCode(undefined)
    setVoucherInput("")
    checkout.reset()
  }

  return {
    selection,
    deliveryAddresses,
    selectedAddress,
    selectAddress,
    creditOrder:
      checkout.data && "creditDays" in checkout.data
        ? checkout.data
        : undefined,
    controls: {
      quote,
      selectedItemCount: selection.selectedItemCount,
      isSubmittingCheckout,
      isCheckoutDisabled,
      needsDeliveryAddress,
      onCheckout: user ? handleCheckout : undefined,
    } satisfies CheckoutControls,
    summary: {
      isFetchingQuote,
      quoteError: quoteQuery.error && checkoutMessage(quoteQuery.error),
      retryQuote: () => void quoteQuery.refetch(),
      checkoutError: checkout.error && checkoutMessage(checkout.error),
      voucher: {
        voucherInput,
        appliedVoucherCode,
        onVoucherChange: setVoucherInput,
        onApplyVoucher: applyVoucher,
        onRemoveVoucher: removeVoucher,
      },
    },
  }
}
