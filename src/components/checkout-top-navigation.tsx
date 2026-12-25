
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { ShoppingCart } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { useCart } from "@/contexts/cart-context"

export function CheckoutTopNavigation() {
    const { t } = useTranslation()
    const { itemCount } = useCart()

    return (
        <header className="sticky top-0 z-40 border-b bg-background">
            <div className="mx-auto flex min-h-18 max-w-7xl items-center justify-between gap-x-4 px-4 py-3 sm:px-6">
                <div className="flex min-w-0 flex-1 items-center gap-x-4">
                    <Link
                        to="/"
                        aria-label={t("navigation.company")}
                        className="flex shrink-0 items-center gap-2.5"
                    >
                        <img
                            src="/ff_icon.png"
                            alt="Future Foods logo"
                            className="size-9 rounded-md object-cover"
                        />
                    </Link>
                </div>
                <Link
                    to="/cart"
                    aria-label={`Cart${itemCount > 0 ? `, ${itemCount} items` : ""}`}
                    className={buttonVariants({ variant: "ghost", size: "icon", className: "relative" })}
                >
                    <ShoppingCart />
                    {itemCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 grid min-h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] leading-none text-primary-foreground">
                            {itemCount > 99 ? "99+" : itemCount}
                        </span>
                    )}
                </Link>
            </div>
        </header>
    )
}
