import { Check, Minus, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatPrice } from "@/lib/currency"
import type { CartItem as CartLine } from "@/types/cart"

interface CartItemProps {
  item: CartLine
  isSelected: boolean
  subtotalMinor?: number
  isSubmittingCheckout: boolean
  isSaving: boolean
  onToggle: (slug: string) => void
  updateQuantity: (productId: string, quantity: number) => void
}

export function CartItem({
  item,
  isSelected,
  subtotalMinor,
  isSubmittingCheckout,
  isSaving,
  onToggle,
  updateQuantity,
}: CartItemProps) {
  return (
    <Card className="rounded-2xl border-0 shadow-sm">
      <CardContent className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap sm:p-5">
        <button
          aria-label={`${isSelected ? "Deselect" : "Select"} ${item.name}`}
          disabled={isSubmittingCheckout}
          aria-pressed={isSelected}
          onClick={() => onToggle(item.slug)}
          className={`grid size-8 shrink-0 place-items-center rounded-md border ${isSelected ? "border-foreground bg-foreground text-background" : "bg-background"}`}
        >
          {isSelected && <Check className="size-5" />}
        </button>
        {item.image ? (
          <img
            src={item.image.url}
            alt={item.image.alt || item.name}
            className="h-[100px] w-[100px] max-w-none shrink-0 rounded-xl bg-muted object-cover sm:h-[152px] sm:w-[152px]"
          />
        ) : (
          <div className="grid h-[100px] w-[100px] shrink-0 place-items-center rounded-xl bg-muted text-xs text-muted-foreground sm:h-[152px] sm:w-[152px]">
            Image
          </div>
        )}
        <div className="min-w-0 flex-1 self-stretch">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 font-medium">{item.name}</h3>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${item.name}`}
              disabled={isSubmittingCheckout || isSaving}
              onClick={() => updateQuantity(item.id, 0)}
            >
              <Trash2 />
            </Button>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            30 days free return · T&amp;C apply
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center rounded-full border">
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={isSubmittingCheckout || isSaving}
                aria-label={`Decrease ${item.name} quantity`}
                onClick={() => updateQuantity(item.id, item.quantity - 1)}
              >
                <Minus />
              </Button>
              <span className="w-8 text-center text-sm font-semibold">
                {item.quantity}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={
                  isSubmittingCheckout || isSaving || item.quantity >= 999
                }
                aria-label={`Increase ${item.name} quantity`}
                onClick={() => updateQuantity(item.id, item.quantity + 1)}
              >
                <Plus />
              </Button>
            </div>
            <span className="text-lg font-semibold">
              {isSelected && formatPrice(subtotalMinor)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
