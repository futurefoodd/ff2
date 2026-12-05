import { useMemo, useState } from "react"
import {
  Check,
  ChevronRight,
  HelpCircle,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
} from "lucide-react"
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
import { StickyCartBar } from "@/components/sticky-cart-bar"

interface CheckoutProps {
  product_name: string
  amount: number
  quantity: number
}

export function CartPage() {
  const formatPrice = (price: number) => `RM ${price.toFixed(2)}`
  const { items, updateQuantity, removeItem } = useCart()
  const [loading, setLoading] = useState(false)
  const [deselectedSlugs, setDeselectedSlugs] = useState<string[]>([])

  const selectedItems = items.filter(
    (item) => !deselectedSlugs.includes(item.slug)
  )
  const selectedTotal = useMemo(
    () =>
      selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems]
  )
  const allSelected = items.length > 0 && selectedItems.length === items.length

  const toggleItem = (slug: string) => {
    setDeselectedSlugs((current) =>
      current.includes(slug)
        ? current.filter((itemSlug) => itemSlug !== slug)
        : [...current, slug]
    )
  }

  const removeCartItem = (slug: string) => {
    removeItem(slug)
    setDeselectedSlugs((current) =>
      current.filter((itemSlug) => itemSlug !== slug)
    )
  }

  const handleCheckout = async () => {
    if (!selectedItems.length) return
    const checkoutBody: CheckoutProps[] = selectedItems.map((item) => ({
      product_name: item.name,
      amount: item.price * item.quantity,
      quantity: item.quantity,
    }))
    try {
      setLoading(true)
      const response = await fetch(
        "http://localhost:8443/api/v1/stripe/create-checkout-session",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: checkoutBody }),
        }
      )
      const data: { url?: string; error?: string } = await response.json()
      if (!response.ok || !data.url) {
        throw new Error(data.error || "Failed to create checkout session")
      }
      window.location.href = data.url
    } catch (error) {
      console.error(error)
      alert("Unable to start checkout")
    } finally {
      setLoading(false)
    }
  }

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
              <button className="flex w-full items-center gap-4 rounded-3xl border bg-card p-5 text-left shadow-sm sm:px-7">
                <MapPin className="size-6 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-red-700">
                    Select a delivery address
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground sm:text-base">
                    Login/Register to add an address or view saved addresses.
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0" />
              </button>

              <div className="rounded-3xl bg-muted/40 p-4 sm:p-6">
                <div className="mb-4 flex items-start gap-4">
                  <button
                    aria-label={
                      allSelected
                        ? "Deselect all products"
                        : "Select all products"
                    }
                    aria-pressed={allSelected}
                    onClick={() =>
                      setDeselectedSlugs(
                        allSelected ? items.map((item) => item.slug) : []
                      )
                    }
                    className={`mt-1 grid size-8 shrink-0 place-items-center rounded-md border ${allSelected ? "border-foreground bg-foreground text-background" : "bg-background"}`}
                  >
                    {allSelected && <Check className="size-5" />}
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
                  {items.map((item) => {
                    const checked = !deselectedSlugs.includes(item.slug)
                    return (
                      <Card
                        key={item.slug}
                        className="rounded-2xl border-0 shadow-sm"
                      >
                        <CardContent className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap sm:p-5">
                          <button
                            aria-label={`${checked ? "Deselect" : "Select"} ${item.name}`}
                            aria-pressed={checked}
                            onClick={() => toggleItem(item.slug)}
                            className={`grid size-8 shrink-0 place-items-center rounded-md border ${checked ? "border-foreground bg-foreground text-background" : "bg-background"}`}
                          >
                            {checked && <Check className="size-5" />}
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
                              <h3 className="line-clamp-2 font-medium">
                                {item.name}
                              </h3>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Remove ${item.name}`}
                                onClick={() => removeCartItem(item.slug)}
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
                                  aria-label={`Decrease ${item.name} quantity`}
                                  onClick={() =>
                                    updateQuantity(item.slug, item.quantity - 1)
                                  }
                                >
                                  <Minus />
                                </Button>
                                <span className="w-8 text-center text-sm font-semibold">
                                  {item.quantity}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Increase ${item.name} quantity`}
                                  onClick={() =>
                                    updateQuantity(item.slug, item.quantity + 1)
                                  }
                                >
                                  <Plus />
                                </Button>
                              </div>
                              <span className="text-lg font-semibold">
                                {formatPrice(item.price * item.quantity)}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </div>
            </section>

            <Card className="h-fit rounded-3xl lg:sticky lg:top-6">
              <CardHeader>
                <CardTitle>Order summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex justify-between gap-4 border-t pt-4 font-semibold">
                  <span>
                    Sub-total (
                    {selectedItems.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    )}{" "}
                    item
                    {selectedItems.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    ) === 1
                      ? ""
                      : "s"}
                    )
                  </span>
                  <span>{formatPrice(selectedTotal)}</span>
                </div>
                <div className="border-t pt-4">
                  <div className="flex items-center gap-2 font-medium">
                    Shipping{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      (Incl. SST)
                    </span>
                    <HelpCircle className="size-4 text-muted-foreground" />
                  </div>
                  <div className="mt-2 flex justify-between gap-4 text-sm text-muted-foreground">
                    <span>Delivery</span>
                    <span className="text-right">Calculated at checkout</span>
                  </div>
                </div>
                <div className="flex justify-between border-t pt-4 text-lg font-semibold">
                  <span>
                    Total{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      (Including GST)
                    </span>
                  </span>
                  <span>{formatPrice(selectedTotal)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                  <Truck className="size-5" /> Shipping calculated at checkout
                </div>
                <Button
                  className="w-full"
                  onClick={handleCheckout}
                  disabled={loading || selectedItems.length === 0}
                >
                  {loading
                    ? "Processing..."
                    : `Checkout (${selectedItems.reduce((sum, item) => sum + item.quantity, 0)})`}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      {items.length > 0 && (
        <StickyCartBar
          mode="cart"
          allSelected={allSelected}
          selectedTotal={selectedTotal}
          selectedItemCount={selectedItems.reduce(
            (sum, item) => sum + item.quantity,
            0
          )}
          loading={loading}
          onToggleAll={() =>
            setDeselectedSlugs(
              allSelected ? items.map((item) => item.slug) : []
            )
          }
          onCheckout={handleCheckout}
        />
      )}
      {items.length > 0 && <div className="h-24 lg:hidden" />}
    </div>
  )
}
