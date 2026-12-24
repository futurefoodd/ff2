import { Dialog } from "@base-ui/react/dialog"
import { Button } from "@/components/ui/button"
import type { CheckoutControls } from "@/hooks/use-cart-checkout"
import { CartSignInPrompt } from "./cart-dialog"

type CheckoutButtonProps = Pick<
  CheckoutControls,
  "onCheckout" | "needsDeliveryAddress"
> & {
  className: string
  disabled: boolean
  children: string
}

export function CheckoutButton({
  onCheckout,
  needsDeliveryAddress,
  children,
  ...props
}: CheckoutButtonProps) {
  if (onCheckout) {
    return (
      <Button {...props} onClick={onCheckout}>
        {needsDeliveryAddress ? "Address required" : children}
      </Button>
    )
  }

  return (
    <Dialog.Root>
      <Dialog.Trigger
        render={<Button {...props}>{children}</Button>}
        disabled={props.disabled}
      />
      <CartSignInPrompt action="checkout" />
    </Dialog.Root>
  )
}
