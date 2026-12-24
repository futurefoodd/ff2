import { HelpCircle } from "lucide-react"
import { formatPrice } from "@/lib/currency"
import { cn } from "@/lib/utils"
import type { CheckoutQuote } from "@/services/checkout"

interface CartTotalsProps {
  quote?: CheckoutQuote
  selectedItemCount: number
  isCompact?: boolean
}

export function CartTotals({
  quote,
  selectedItemCount,
  isCompact = false,
}: CartTotalsProps) {
  return (
    <>
      <div
        className={cn(
          "flex justify-between gap-4",
          isCompact ? "text-sm" : "border-t pt-4 font-semibold"
        )}
      >
        <span>
          Sub-total ({selectedItemCount}{" "}
          {selectedItemCount === 1 ? "item" : "items"})
        </span>
        <span className={isCompact ? "font-semibold" : undefined}>
          {formatPrice(quote?.subtotal)}
        </span>
      </div>
      {quote && quote.discount > 0 && (
        <div className="flex justify-between gap-4 text-sm text-emerald-700">
          <span>Voucher discount</span>
          <span>−{formatPrice(quote.discount)}</span>
        </div>
      )}
      <div className={isCompact ? "border-t pt-3" : "border-t pt-4"}>
        <div
          className={cn(
            "flex items-center gap-2 font-medium",
            isCompact && "text-sm"
          )}
        >
          Shipping{" "}
          <span
            className={cn(
              "font-normal text-muted-foreground",
              !isCompact && "text-sm"
            )}
          >
            (Incl. SST)
          </span>
          <HelpCircle className="size-4 text-muted-foreground" />
        </div>
        <div className="mt-2 flex justify-between gap-4 text-sm text-muted-foreground">
          <span>Delivery</span>
          <span className={isCompact ? undefined : "text-right"}>
            Calculated at checkout
          </span>
        </div>
      </div>
      <div
        className={cn(
          "flex justify-between border-t font-semibold",
          isCompact ? "pt-3" : "pt-4 text-lg"
        )}
      >
        <span>
          Total{" "}
          <span
            className={cn(
              "font-normal text-muted-foreground",
              isCompact ? "text-xs" : "text-sm"
            )}
          >
            (Including GST)
          </span>
        </span>
        <span>{formatPrice(quote?.total)}</span>
      </div>
    </>
  )
}
