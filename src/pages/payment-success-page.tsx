import { CheckCircle2, Clock } from "lucide-react"
import { Link } from "react-router-dom"

import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useAuth } from "@/contexts/auth-context"
import { usePaymentStatus } from "@/hooks/use-payment-status"

export function PaymentSuccessPage() {
  const { user } = useAuth()
  return <PaymentResult key={user?.id ?? "guest"} />
}

function PaymentResult() {
  const { isPaid, isUnverified, canRetry, isChecking, checkAgain } =
    usePaymentStatus()

  return (
    <div className="min-h-svh bg-background">
      <main className="mx-auto max-w-7xl px-6 py-16 lg:px-12">
        <Card className="max-w-xl rounded-3xl">
          <CardHeader>
            {isPaid ? (
              <CheckCircle2 className="size-8 text-primary" />
            ) : (
              <Clock className="size-8 text-primary" />
            )}
            <CardTitle className="mt-3">
              {isPaid
                ? "Payment successful"
                : isUnverified
                  ? "Payment not verified"
                  : "Awaiting payment confirmation"}
            </CardTitle>
            <CardDescription>
              {isPaid
                ? "Thank you. Your payment was received and your order is confirmed."
                : isUnverified
                  ? "We could not confirm this payment. Check your order before trying again."
                  : "We’re waiting for a payment update. Please avoid paying again."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            {canRetry && (
              <button
                className={buttonVariants({ variant: "outline" })}
                disabled={isChecking}
                onClick={checkAgain}
              >
                Check again
              </button>
            )}
            <Link to="/products" className={buttonVariants()}>
              Continue shopping
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
