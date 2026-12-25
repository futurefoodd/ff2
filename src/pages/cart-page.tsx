import { ShoppingBag } from "lucide-react"
import { Link } from "react-router-dom"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useCart } from "@/contexts/cart-context"
import { useAuth } from "@/contexts/auth-context"
import { CartItemList } from "@/components/cart/cart-item-list"
import { CartOrderSummary } from "@/components/cart/cart-order-summary"
import { CreditOrderConfirmation } from "@/components/cart/credit-order-confirmation"
import { useCartCheckout } from "@/hooks/use-cart-checkout"
import { DeliveryAddressDialog } from "@/components/delivery-address-dialog"
import { StickyCartBar } from "@/components/sticky-cart-bar"

export function CartPage() {
  const { user } = useAuth()
  return <CustomerCart key={user?.id ?? "guest"} />
}

function CustomerCart() {
  const { items, updateQuantity, isLoading, isSaving, isError, retry } =
    useCart()
  const { user } = useAuth()
  const {
    selection,
    deliveryAddresses,
    selectedAddress,
    selectAddress,
    controls,
    summary,
    creditOrder,
  } = useCartCheckout(items, isSaving)

  if (creditOrder) return <CreditOrderConfirmation {...creditOrder} />
  if (isLoading)
    return (
      <p className="p-8" role="status">
        Loading your cart…
      </p>
    )
  if (isError)
    return (
      <main className="space-y-4 p-8">
        <p role="alert">Could not load your cart.</p>
        <Button onClick={retry}>Try again</Button>
      </main>
    )

  return (
    <div className="min-h-svh bg-background">
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-12 lg:py-12">
        <h1 className="text-3xl font-semibold tracking-tight">
          Bag ({items.length})
        </h1>
        {items.length === 0 ? (
          <Card className="mt-8 max-w-xl rounded-3xl">
            <CardHeader>
              <ShoppingBag className="size-8 text-primary" />
              <CardTitle className="mt-3">Your cart is empty</CardTitle>
              <CardDescription>Add a product to get started.</CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/products" className={buttonVariants()}>
                Browse products
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
            <section className="space-y-8" aria-label="Cart items">
              <div inert={controls.isSubmittingCheckout}>
                <DeliveryAddressDialog
                  userId={user?.id}
                  deliveryAddresses={deliveryAddresses}
                  selectedAddress={selectedAddress}
                  onSelect={selectAddress}
                />
              </div>
              <CartItemList
                items={items}
                quote={controls.quote}
                deselectedSlugs={selection.deselectedSlugs}
                isAllSelected={selection.isAllSelected}
                onToggleAll={selection.toggleAll}
                onToggle={selection.toggleItem}
                isSubmittingCheckout={controls.isSubmittingCheckout}
                isSaving={isSaving}
                updateQuantity={updateQuantity}
              />
            </section>
            <CartOrderSummary {...controls} {...summary} />
          </div>
        )}
      </main>
      {items.length > 0 && (
        <StickyCartBar
          mode="cart"
          {...controls}
          isAllSelected={selection.isAllSelected}
          onToggleAll={selection.toggleAll}
        />
      )}
      {items.length > 0 && <div className="h-24 lg:hidden" />}
    </div>
  )
}
