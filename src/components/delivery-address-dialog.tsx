import { useState } from "react"
import { Dialog } from "@base-ui/react/dialog"
import { Check, ChevronRight, MapPin, Plus } from "lucide-react"
import {
  CartDialogContent,
  CartSignInPrompt,
} from "@/components/cart/cart-dialog"
import { DeliveryAddressForm } from "@/components/cart/delivery-address-form"
import { Button } from "@/components/ui/button"
import type { useDeliveryAddresses } from "@/hooks/use-delivery-addresses"
import type { Address } from "@/services/addresses"

function addressText(address: Address) {
  return [
    address.address_line_1,
    address.address_line_2,
    address.postal_code + " " + address.city,
    address.state,
    address.country_code,
  ]
    .filter(Boolean)
    .join(", ")
}

interface AddressDialogProps {
  userId?: string
  deliveryAddresses: ReturnType<typeof useDeliveryAddresses>
  selectedAddress?: Address
  onSelect: (id: string) => void
}

export function DeliveryAddressDialog({
  userId,
  deliveryAddresses: { addresses, saveAddress },
  selectedAddress,
  onSelect,
}: AddressDialogProps) {
  const [isOpen, setOpen] = useState(false)
  const [isAdding, setAdding] = useState(false)

  function selectAddress(address: Address) {
    onSelect(address.id)
    setOpen(false)
  }

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setAdding(false)
      }}
    >
      <Dialog.Trigger className="flex w-full items-center gap-4 rounded-3xl border bg-card p-5 text-left shadow-sm hover:border-primary focus-visible:ring-2 focus-visible:ring-ring sm:px-7">
        <MapPin className="size-6 shrink-0" />
        <span className="min-w-0 flex-1 wrap-anywhere">
          <span className="block font-semibold">
            {selectedAddress
              ? selectedAddress.full_name
              : "Select a delivery address"}
          </span>
          <span className="mt-1 block text-sm text-muted-foreground">
            {selectedAddress
              ? addressText(selectedAddress)
              : userId
                ? "Choose a saved address or add a new one."
                : "Sign in to add an address or view saved addresses."}
          </span>
        </span>
        {selectedAddress && (
          <span className="text-sm font-medium text-primary">Change</span>
        )}
        <ChevronRight className="size-5 shrink-0" />
      </Dialog.Trigger>
      {!userId ? (
        <CartSignInPrompt action="address" />
      ) : (
        <CartDialogContent
          title={isAdding ? "Add a delivery address" : "Delivery address"}
          description={
            isAdding
              ? "Save this address to your account for future orders."
              : "Choose where you’d like this order delivered."
          }
        >
          {isAdding ? (
            <DeliveryAddressForm
              onBack={() => setAdding(false)}
              onSave={async (address) =>
                selectAddress(await saveAddress(address))
              }
            />
          ) : addresses.isPending ? (
            <p role="status">Loading addresses…</p>
          ) : addresses.isError ? (
            <div role="alert">
              Could not load addresses.{" "}
              <Button variant="link" onClick={() => void addresses.refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {addresses.data.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  You have no saved addresses yet.
                </p>
              )}
              {addresses.data.map((address) => (
                <button
                  key={address.id}
                  type="button"
                  onClick={() => selectAddress(address)}
                  aria-pressed={address.id === selectedAddress?.id}
                  className="flex w-full items-center gap-3 rounded-2xl border p-4 text-left hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary/5"
                >
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    <span className="font-semibold">{address.full_name}</span>
                    <span className="ml-2 text-sm text-muted-foreground">
                      {address.phone}
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {addressText(address)}
                    </span>
                  </span>
                  {address.id === selectedAddress?.id && (
                    <Check className="size-5 shrink-0 text-primary" />
                  )}
                </button>
              ))}
              <Button
                className="w-full"
                variant="outline"
                onClick={() => setAdding(true)}
              >
                <Plus /> Add new address
              </Button>
            </div>
          )}
        </CartDialogContent>
      )}
    </Dialog.Root>
  )
}
