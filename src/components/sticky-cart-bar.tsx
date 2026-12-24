import { useState } from "react"
import {
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  ShoppingCart,
} from "lucide-react"

import { CartTotals } from "@/components/cart/cart-totals"
import { CheckoutButton } from "@/components/cart/checkout-button"
import type { CheckoutControls } from "@/hooks/use-cart-checkout"
import { formatPrice } from "@/lib/currency"
import { Button } from "@/components/ui/button"

type CartBarProps = CheckoutControls & {
  mode: "cart"
  isAllSelected: boolean
  onToggleAll: () => void
}

type ProductBarProps = {
  mode: "product"
  quantity: number
  onQuantityChange: (quantity: number) => void
  onAddToCart: () => void
}

type StickyCartBarProps = CartBarProps | ProductBarProps

export function StickyCartBar(props: StickyCartBarProps) {
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false)

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(0,0,0,0.12)] lg:hidden">
      {props.mode === "cart" && isSummaryExpanded && (
        <div className="space-y-4 border-b px-5 py-4">
          <CartTotals
            quote={props.quote}
            selectedItemCount={props.selectedItemCount}
            isCompact
          />
        </div>
      )}

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 p-3 sm:px-6">
        {props.mode === "cart" ? (
          <>
            <button
              aria-label={
                props.isAllSelected
                  ? "Deselect all products"
                  : "Select all products"
              }
              aria-pressed={props.isAllSelected}
              disabled={props.isSubmittingCheckout}
              onClick={props.onToggleAll}
              className="flex shrink-0 items-center gap-2 text-sm"
            >
              <span
                className={`grid size-8 place-items-center rounded-md border ${props.isAllSelected ? "border-foreground bg-foreground text-background" : ""}`}
              >
                {props.isAllSelected && <Check className="size-5" />}
              </span>
              All
            </button>
            <button
              aria-expanded={isSummaryExpanded}
              aria-label={
                isSummaryExpanded ? "Hide order details" : "Show order details"
              }
              onClick={() => setIsSummaryExpanded((expanded) => !expanded)}
              className="min-w-0 flex-1 text-right"
            >
              <span className="flex items-center justify-end gap-2 font-semibold">
                <span className="truncate">
                  {formatPrice(props.quote?.total)}
                </span>
                {isSummaryExpanded ? (
                  <ChevronDown className="size-5 shrink-0" />
                ) : (
                  <ChevronUp className="size-5 shrink-0" />
                )}
              </span>
              <span className="block text-xs text-emerald-700">
                {props.quote?.creditDays
                  ? `Due in ${props.quote.creditDays} days`
                  : "Shipping at checkout"}
              </span>
            </button>
            <CheckoutButton
              className="shrink-0"
              onCheckout={props.onCheckout}
              disabled={props.isCheckoutDisabled}
              needsDeliveryAddress={props.needsDeliveryAddress}
            >
              {props.isSubmittingCheckout
                ? "Processing..."
                : props.quote?.creditDays
                  ? "Order on credit"
                  : `Checkout (${props.selectedItemCount})`}
            </CheckoutButton>
          </>
        ) : (
          <>
            <div className="flex shrink-0 items-center rounded-full border">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Decrease quantity"
                disabled={props.quantity <= 1}
                onClick={() =>
                  props.onQuantityChange(Math.max(1, props.quantity - 1))
                }
              >
                <Minus />
              </Button>
              <span className="w-8 text-center text-sm font-semibold">
                {props.quantity}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Increase quantity"
                onClick={() => props.onQuantityChange(props.quantity + 1)}
              >
                <Plus />
              </Button>
            </div>
            <Button className="flex-1" onClick={props.onAddToCart}>
              <ShoppingCart /> Add to cart
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
