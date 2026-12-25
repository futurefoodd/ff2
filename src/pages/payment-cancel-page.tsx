import { CircleX } from "lucide-react"
import { Link } from "react-router-dom"

import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export function PaymentCancelPage() {
  return (
    <div className="min-h-svh bg-background">
      <main className="mx-auto max-w-7xl px-6 py-16 lg:px-12">
        <Card className="max-w-xl rounded-3xl">
          <CardHeader>
            <CircleX className="size-8 text-primary" />
            <CardTitle className="mt-3">Payment cancelled</CardTitle>
            <CardDescription>
              No charge was made. Your cart is still here if you want to try
              again.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Link to="/cart" className={buttonVariants()}>
              Return to cart
            </Link>
            <Link
              to="/products"
              className={buttonVariants({ variant: "outline" })}
            >
              Continue shopping
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
