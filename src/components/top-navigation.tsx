import { LogOut, Menu, ShoppingCart, UserRound } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"

import { LanguageSelect } from "@/components/language-select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button, buttonVariants } from "@/components/ui/button"
import { useCart } from "@/contexts/cart-context"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { useAuth } from "@/contexts/auth-context"

const navigationItems = [
  "home",
  "products",
  // "doctorsForum",
  "upskill",
  "tour",
] as const

function navigationTo(item: (typeof navigationItems)[number]) {
  // if (item === "doctorsForum") return "/doctors-forum"

  return `/${item}`
}

export function TopNavigation() {
  const { t } = useTranslation()
  const { itemCount } = useCart()
  const { user, signOut } = useAuth()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const closeMobileMenu = () => setIsMobileMenuOpen(false)
  const dieteticsItems = [
    // {
    //   label: "Our Food Story",
    //   to: "/dual-therapy",
    // },
    {
      label: "Fruit Chews",
      to: "/gut-brain-axis-probiotics",
    },
    {
      label: "Food & Family",
      to: "/bio-therapeutics-neurodivergence",
    },
    {
      label: "Request for Nutrition Consult",
      to: "/consultations",
    },
  ]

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

          <NavigationMenu
            aria-label={t("navigation.primary")}
            className="hidden flex-1 overflow-visible md:flex"
          >
            <NavigationMenuList className="min-w-max justify-start gap-1 text-muted-foreground md:justify-center">
              {navigationItems.slice(0, 3).map((item) => (
                <NavigationMenuItem key={item}>
                  <NavigationMenuLink
                    className="px-3.5 py-2 hover:text-foreground"
                    render={<Link to={navigationTo(item)} />}
                  >
                    {t(`navigation.${item}`)}
                  </NavigationMenuLink>
                </NavigationMenuItem>
              ))}
              <NavigationMenuItem>
                <NavigationMenuTrigger className="px-3.5 text-muted-foreground hover:text-foreground">
                  {t("navigation.dietetics")}
                </NavigationMenuTrigger>
                <NavigationMenuContent className="w-80 p-1.5">
                  <ul>
                    {dieteticsItems.map((item) => (
                      <li key={item.to}>
                        <NavigationMenuLink render={<Link to={item.to} />}>
                          {item.label}
                        </NavigationMenuLink>
                      </li>
                    ))}
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
              {navigationItems.slice(3).map((item) => (
                <NavigationMenuItem key={item}>
                  <NavigationMenuLink
                    className="px-3.5 py-2 hover:text-foreground"
                    render={<Link to={navigationTo(item)} />}
                  >
                    {t(`navigation.${item}`)}
                  </NavigationMenuLink>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            to="/cart"
            aria-label={`Cart${itemCount > 0 ? `, ${itemCount} items` : ""}`}
            className={buttonVariants({ variant: "ghost", size: "icon", className: "relative md:hidden" })}
          >
            <ShoppingCart />
            {itemCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 grid min-h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] leading-none text-primary-foreground">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </Link>
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label={t("navigation.openMenu")}
                />
              }
            >
              <Menu />
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(22rem,85vw)] p-0">
              <SheetHeader className="border-b pr-14">
                <SheetTitle>{t("navigation.menu")}</SheetTitle>
              </SheetHeader>
              <nav aria-label={t("navigation.primary")} className="p-3">
                <ul className="space-y-1">
                  {navigationItems.slice(0, 3).map((item) => (
                    <li key={item}>
                      <Link
                        className="block rounded-xl px-3 py-3 text-sm font-medium hover:bg-accent"
                        to={navigationTo(item)}
                        onClick={closeMobileMenu}
                      >
                        {t(`navigation.${item}`)}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <details className="group">
                      <summary className="cursor-pointer rounded-xl px-3 py-3 text-sm font-medium hover:bg-accent">
                        {t("navigation.dietetics")}
                      </summary>
                      <ul className="mt-1 border-l border-border pl-3">
                        {dieteticsItems.map((item) => (
                          <li key={item.to}>
                            <Link
                              className="block rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                              to={item.to}
                              onClick={closeMobileMenu}
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                  {navigationItems.slice(3).map((item) => (
                    <li key={item}>
                      <Link
                        className="block rounded-xl px-3 py-3 text-sm font-medium hover:bg-accent"
                        to={navigationTo(item)}
                        onClick={closeMobileMenu}
                      >
                        {t(`navigation.${item}`)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="grid gap-2 border-t p-3">
                <Link
                  to="/cart"
                  className={buttonVariants({ variant: "ghost" })}
                  onClick={closeMobileMenu}
                >
                  <ShoppingCart /> Cart{itemCount > 0 && ` (${itemCount})`}
                </Link>
                {!user && (
                  <>
                    <Link
                      to="/sign-in"
                      className={buttonVariants({ variant: "outline" })}
                      onClick={closeMobileMenu}
                    >
                      {t("navigation.signIn")}
                    </Link>
                    <Link
                      to="/sign-up"
                      className={buttonVariants()}
                      onClick={closeMobileMenu}
                    >
                      {t("navigation.signUp")}
                    </Link>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
          <div className="hidden items-center gap-1 md:flex">
            <Link
              to="/cart"
              aria-label="Cart"
              className={buttonVariants({ variant: "ghost", size: "icon" })}
            >
              <ShoppingCart />
              {itemCount > 0 && (
                <span className="sr-only">{itemCount} items in cart</span>
              )}
            </Link>
            {!user && (
              <>
                <Link
                  to="/sign-in"
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  {t("navigation.signIn")}
                </Link>
                <Link to="/sign-up" className={buttonVariants({ size: "sm" })}>
                  {t("navigation.signUp")}
                </Link>
              </>
            )}
          </div>
          <LanguageSelect />
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="overflow-hidden rounded-full"
                    aria-label="Account menu"
                  />
                }
              >
                {typeof (user.user_metadata?.avatar_url ??
                  user.user_metadata?.picture) === "string" ? (
                  <img
                    src={String(
                      user.user_metadata?.avatar_url ??
                        user.user_metadata?.picture
                    )}
                    alt=""
                    className="size-full rounded-full object-cover"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center rounded-full bg-muted text-sm font-medium">
                    {String(
                      user.user_metadata?.full_name ??
                        user.user_metadata?.name ??
                        user.email ??
                        "U"
                    )
                      .charAt(0)
                      .toUpperCase()}
                  </span>
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem render={<Link to="/profile" />}>
                  <UserRound aria-hidden="true" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void signOut()}>
                  <LogOut aria-hidden="true" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  )
}
