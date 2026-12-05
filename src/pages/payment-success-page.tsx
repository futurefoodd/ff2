import { CheckCircle2 } from "lucide-react"
import { useEffect } from "react"
import { Link } from "react-router-dom"

import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useCart } from "@/contexts/cart-context"

export function PaymentSuccessPage() {
  const { clearCart } = useCart()

  useEffect(() => {
    clearCart()
  }, [clearCart])

  return (
    <div className="min-h-svh bg-background">
      <main className="mx-auto max-w-7xl px-6 py-16 lg:px-12">
        <Card className="max-w-xl rounded-3xl">
          <CardHeader>
            <CheckCircle2 className="size-8 text-primary" />
            <CardTitle className="mt-3">Payment successful</CardTitle>
            <CardDescription>
              Thank you. Your payment was received and your order is confirmed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/products" className={buttonVariants()}>
              Continue shopping
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
