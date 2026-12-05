import { Outlet } from "react-router-dom"
import {CheckoutTopNavigation} from "@/components/checkout-top-navigation"

export function CheckoutLayout() {
  return (
    <>
      <CheckoutTopNavigation />
      <main>
        <Outlet />
      </main>
    </>
  )
}