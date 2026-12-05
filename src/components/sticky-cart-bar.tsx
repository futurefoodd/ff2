import { useState } from "react"
import { Check, ChevronDown, ChevronUp, HelpCircle, Minus, Plus, ShoppingCart } from "lucide-react"

import { Button } from "@/components/ui/button"

type CartBarProps = {
  mode: "cart"
  allSelected: boolean
  selectedTotal: number
  selectedItemCount: number
  loading: boolean
  onToggleAll: () => void
  onCheckout: () => void
}

type ProductBarProps = {
  mode: "product"
  quantity: number
  onQuantityChange: (quantity: number) => void
  onAddToCart: () => void
}

type StickyCartBarProps = CartBarProps | ProductBarProps

export function StickyCartBar(props: StickyCartBarProps) {
  const [summaryExpanded, setSummaryExpanded] = useState(false)
  const formatPrice = (price: number) => `RM ${price.toFixed(2)}`

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(0,0,0,0.12)] lg:hidden">
      {props.mode === "cart" && summaryExpanded && (
        <div className="space-y-4 border-b px-5 py-4">
          <div className="flex justify-between gap-4 text-sm">
            <span>Sub-total ({props.selectedItemCount} item{props.selectedItemCount === 1 ? "" : "s"})</span>
            <span className="font-semibold">{formatPrice(props.selectedTotal)}</span>
          </div>
          <div className="border-t pt-3">
            <div className="flex items-center gap-2 text-sm font-medium">Shipping <span className="font-normal text-muted-foreground">(Incl. SST)</span><HelpCircle className="size-4 text-muted-foreground" /></div>
            <div className="mt-2 flex justify-between gap-4 text-sm text-muted-foreground"><span>Delivery</span><span>Calculated at checkout</span></div>
          </div>
          <div className="flex justify-between border-t pt-3 font-semibold">
            <span>Total <span className="text-xs font-normal text-muted-foreground">(Including GST)</span></span>
            <span>{formatPrice(props.selectedTotal)}</span>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 p-3 sm:px-6">
        {props.mode === "cart" ? (
          <>
            <button
              aria-label={props.allSelected ? "Deselect all products" : "Select all products"}
              aria-pressed={props.allSelected}
              onClick={props.onToggleAll}
              className="flex shrink-0 items-center gap-2 text-sm"
            >
              <span className={`grid size-8 place-items-center rounded-md border ${props.allSelected ? "border-foreground bg-foreground text-background" : ""}`}>{props.allSelected && <Check className="size-5" />}</span>All
            </button>
            <button
              aria-expanded={summaryExpanded}
              aria-label={summaryExpanded ? "Hide order details" : "Show order details"}
              onClick={() => setSummaryExpanded((expanded) => !expanded)}
              className="min-w-0 flex-1 text-right"
            >
              <span className="flex items-center justify-end gap-2 font-semibold"><span className="truncate">{formatPrice(props.selectedTotal)}</span>{summaryExpanded ? <ChevronDown className="size-5 shrink-0" /> : <ChevronUp className="size-5 shrink-0" />}</span>
              <span className="block text-xs text-emerald-700">Shipping at checkout</span>
            </button>
            <Button className="shrink-0" onClick={props.onCheckout} disabled={props.loading || props.selectedItemCount === 0}>
              {props.loading ? "Processing..." : `Checkout (${props.selectedItemCount})`}
            </Button>
          </>
        ) : (
          <>
            <div className="flex shrink-0 items-center rounded-full border">
              <Button variant="ghost" size="icon-sm" aria-label="Decrease quantity" disabled={props.quantity <= 1} onClick={() => props.onQuantityChange(Math.max(1, props.quantity - 1))}><Minus /></Button>
              <span className="w-8 text-center text-sm font-semibold">{props.quantity}</span>
              <Button variant="ghost" size="icon-sm" aria-label="Increase quantity" onClick={() => props.onQuantityChange(props.quantity + 1)}><Plus /></Button>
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
