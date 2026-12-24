import { Truck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckoutButton } from "@/components/cart/checkout-button"
import type { CheckoutControls } from "@/hooks/use-cart-checkout"
import { formatPrice } from "@/lib/currency"
import { CartTotals } from "./cart-totals"
import { VoucherInput, type VoucherControls } from "./voucher-input"

interface CartOrderSummaryProps extends CheckoutControls {
  quoteError: string | null
  checkoutError: string | null
  isFetchingQuote: boolean
  retryQuote: () => void
  voucher: VoucherControls
}

export function CartOrderSummary({
  quote,
  selectedItemCount,
  isSubmittingCheckout,
  isCheckoutDisabled,
  needsDeliveryAddress,
  onCheckout,
  quoteError,
  checkoutError,
  isFetchingQuote,
  retryQuote,
  voucher,
}: CartOrderSummaryProps) {
  return (
    <Card className="h-fit rounded-3xl lg:sticky lg:top-6">
      <CardHeader>
        <CardTitle>Order summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <VoucherInput
          {...voucher}
          isFetchingQuote={isFetchingQuote}
          selectedItemCount={selectedItemCount}
          isSubmittingCheckout={isSubmittingCheckout}
          voucherError={voucher.appliedVoucherCode ? quoteError : null}
          discountPercent={quote?.percent}
        />
        {isFetchingQuote && <p role="status">Updating totals…</p>}
        {quoteError && (
          <div className="text-sm text-destructive">
            {!voucher.appliedVoucherCode && <p role="alert">{quoteError}</p>}
            <Button variant="link" onClick={retryQuote}>
              Retry
            </Button>
          </div>
        )}
        <CartTotals quote={quote} selectedItemCount={selectedItemCount} />
        {quote?.creditDays && (
          <p className="text-sm font-medium">
            Due now {formatPrice(quote.dueNow)} · {formatPrice(quote.total)} due
            in {quote.creditDays} days
          </p>
        )}
        <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
          <Truck className="size-5" /> Shipping calculated at checkout
        </div>
        {checkoutError && (
          <p role="alert" className="text-sm text-destructive">
            {checkoutError}
          </p>
        )}
        <CheckoutButton
          className="w-full"
          onCheckout={onCheckout}
          disabled={isCheckoutDisabled}
          needsDeliveryAddress={needsDeliveryAddress}
        >
          {isSubmittingCheckout
            ? "Processing..."
            : quote?.creditDays
              ? "Place order on credit"
              : `Checkout (${selectedItemCount})`}
        </CheckoutButton>
      </CardContent>
    </Card>
  )
}
