import { Check, ChevronRight, Store } from "lucide-react"
import type { CartItem as CartLine } from "@/types/cart"
import type { CheckoutQuote } from "@/services/checkout"
import { CartItem } from "./cart-item"

interface CartItemListProps {
  items: CartLine[]
  quote?: CheckoutQuote
  deselectedSlugs: string[]
  isAllSelected: boolean
  isSubmittingCheckout: boolean
  isSaving: boolean
  onToggleAll: () => void
  onToggle: (slug: string) => void
  updateQuantity: (productId: string, quantity: number) => void
}

export function CartItemList({
  items,
  quote,
  deselectedSlugs,
  isAllSelected,
  isSubmittingCheckout,
  isSaving,
  onToggleAll,
  onToggle,
  updateQuantity,
}: CartItemListProps) {
  const subtotals = new Map(
    quote?.lines.map((line) => [line.productId, line.subtotal])
  )
  return (
    <div className="rounded-3xl bg-muted/40 p-4 sm:p-6">
      <div className="mb-4 flex items-start gap-4">
        <button
          aria-label={
            isAllSelected ? "Deselect all products" : "Select all products"
          }
          disabled={isSubmittingCheckout}
          aria-pressed={isAllSelected}
          onClick={onToggleAll}
          className={`mt-1 grid size-8 shrink-0 place-items-center rounded-md border ${isAllSelected ? "border-foreground bg-foreground text-background" : "bg-background"}`}
        >
          {isAllSelected && <Check className="size-5" />}
        </button>
        <Store className="mt-1 size-6 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 font-semibold">
            Store items <ChevronRight className="size-4" />
          </h2>
          <p className="mt-2 text-sm text-primary sm:text-base">
            Delivery options and charges are calculated at checkout.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {items.map((item) => (
          <CartItem
            key={item.slug}
            item={item}
            isSelected={!deselectedSlugs.includes(item.slug)}
            subtotalMinor={subtotals.get(item.id)}
            isSubmittingCheckout={isSubmittingCheckout}
            isSaving={isSaving}
            onToggle={onToggle}
            updateQuantity={updateQuantity}
          />
        ))}
      </div>
    </div>
  )
}
