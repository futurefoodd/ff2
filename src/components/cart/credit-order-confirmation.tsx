import { Link } from "react-router-dom"
import { buttonVariants } from "@/components/ui/button"
import { formatPrice } from "@/lib/currency"
import type { CreditOrder } from "@/services/checkout"

export function CreditOrderConfirmation({ total, creditDays }: CreditOrder) {
  return (
    <main className="mx-auto max-w-xl space-y-5 px-6 py-16">
      <h1 className="text-3xl font-semibold">Order confirmed on credit</h1>
      <p>
        {formatPrice(total)} is due in {creditDays} days. No payment was taken
        today.
      </p>
      <Link to="/products" className={buttonVariants()}>
        Continue shopping
      </Link>
    </main>
  )
}
