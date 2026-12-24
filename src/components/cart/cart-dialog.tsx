import type { ReactNode } from "react"
import { Dialog } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { Link } from "react-router-dom"
import { buttonVariants } from "@/components/ui/button"

export function CartDialogContent({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm" />
      <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 space-y-5 overflow-y-auto rounded-3xl bg-popover p-5 text-popover-foreground shadow-xl outline-none sm:p-7">
        <div className="pr-9">
          <Dialog.Title className="text-xl font-semibold">{title}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">
            {description}
          </Dialog.Description>
        </div>
        <Dialog.Close
          aria-label="Close"
          className="absolute top-4 right-4 rounded-full p-2 hover:bg-muted"
        >
          <X className="size-5" />
        </Dialog.Close>
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  )
}

export function CartSignInPrompt({
  action,
}: {
  action: "checkout" | "address"
}) {
  return (
    <CartDialogContent
      title={action === "checkout" ? "Checkout" : "Delivery address"}
      description={
        action === "checkout"
          ? "Sign in or create an account to continue to checkout."
          : "Sign in or create an account to manage your saved addresses."
      }
    >
      <div className="flex flex-wrap gap-2">
        <Link className={buttonVariants()} to="/sign-in">
          Sign in
        </Link>
        <Link className={buttonVariants({ variant: "outline" })} to="/sign-up">
          Create account
        </Link>
      </div>
    </CartDialogContent>
  )
}
