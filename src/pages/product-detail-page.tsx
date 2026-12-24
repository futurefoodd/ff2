import { Minus, Plus, ShoppingCart, ZoomIn } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from "@/components/ui/table"
import { useProduct } from "@/hooks/use-products"
import { ProductDetailSkeleton } from "@/components/product-skeletons"
import { StickyCartBar } from "@/components/sticky-cart-bar"
import { useCart } from "@/contexts/cart-context"
import type { ProductDetailResponse } from "@/types/product-responses"

function GalleryPlaceholder({ label }: { label: string }) {
  return (
    <div className="group relative overflow-hidden bg-muted/30">
      <div className="grid aspect-[4/5] place-items-center transition-transform duration-500 ease-out group-hover:scale-110">
        <div className="flex flex-col items-center gap-3 text-center text-sm font-medium text-muted-foreground">
          <ZoomIn className="size-8" />
          <span>{label}</span>
        </div>
      </div>
    </div>
  )
}

export function ProductDetailPage() {
  const { productSlug } = useParams()
  return <ProductDetail key={productSlug} slug={productSlug} />
}

function ProductDetail({ slug }: { slug: string | undefined }) {
  const {
    data: product,
    isPending,
    error,
    refetch,
    isFetching,
  } = useProduct(slug)
  const { addItem } = useCart()
  const [quantity, setQuantity] = useState(1)

  const handleAddToCart = async (product: ProductDetailResponse) => {
    try {
      await addItem(product, quantity)
      toast.success(
        `${quantity} ${quantity === 1 ? "item has" : "items have"} been added to cart`,
        {
          position: "bottom-center",
          closeButton: true,
          classNames: {
            toast: "pr-14! max-lg:mb-[calc(4rem+env(safe-area-inset-bottom))]",
            closeButton: "inset-y-0! right-1! left-auto! my-auto size-11! transform-none! border-0! bg-transparent!",
          },
        }
      )
    } catch {
      toast.error("Unable to add this product to your cart. Please try again.")
    }
  }

  if (isPending || (error && product === undefined)) {
    return (
      <div className="min-h-svh bg-background">
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-12 lg:py-10">
          <Link to="/products" className="text-sm text-muted-foreground">
            ← Back to products
          </Link>
          {isPending ? (
            <ProductDetailSkeleton />
          ) : (
            <div className="mt-6 space-y-4">
              <p role="alert" className="text-destructive">
                Unable to load this product. Please try again.
              </p>
              <Button onClick={() => void refetch()} disabled={isFetching}>
                Try again
              </Button>
            </div>
          )}
        </main>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-svh bg-background">
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-12 lg:py-20">
          <Card className="max-w-xl rounded-3xl">
            <CardHeader>
              <CardTitle>Product not found</CardTitle>
              <CardDescription>
                The product you requested is unavailable.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/products" className={buttonVariants()}>
                Return to products
              </Link>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-svh bg-background">
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-12 lg:py-10">
        <Link
          to="/products"
          className="text-xs font-medium text-muted-foreground hover:text-foreground sm:text-sm"
        >
          ← Back to products
        </Link>
        <section className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)] lg:gap-12">
          {product.images.length > 0 ? (
            <Carousel
              opts={{ loop: product.images.length > 1 }}
              className="px-0"
            >
              <CarouselContent>
                {product.images.map((image, index) => (
                  <CarouselItem key={image.id}>
                    <div className="group overflow-hidden bg-muted/20">
                      <img
                        src={image.url}
                        alt={image.alt || product.name}
                        loading={index === 0 ? "eager" : "lazy"}
                        width={800}
                        height={800}
                        className="aspect-[4/5] w-full object-contain transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                      />
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              {product.images.length > 1 && (
                <>
                  <CarouselPrevious />
                  <CarouselNext />
                </>
              )}
            </Carousel>
          ) : (
            <GalleryPlaceholder label={`${product.name} image unavailable`} />
          )}

          <div className="max-w-xl px-0 lg:pt-3">
            <h1 className="text-xl leading-snug font-semibold tracking-tight sm:text-2xl">
              {product.name}
            </h1>
            {product.description && (
              <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
                {product.description}
              </p>
            )}
            <p className="mt-4 text-lg font-light sm:text-xl">
              RM {product.price.toFixed(2)}
            </p>
            <Card className="mt-6 hidden rounded-2xl shadow-none lg:block">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <p className="text-sm font-medium">Quantity</p>
                  <div className="mt-2 flex items-center rounded-full border">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Decrease quantity"
                      disabled={quantity === 1}
                      onClick={() => setQuantity((current) => current - 1)}
                    >
                      <Minus />
                    </Button>
                    <span className="w-8 text-center text-sm font-semibold">
                      {quantity}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Increase quantity"
                      onClick={() => setQuantity((current) => current + 1)}
                    >
                      <Plus />
                    </Button>
                  </div>
                </div>
                <Button
                  className="min-w-40"
                  onClick={() => handleAddToCart(product)}
                >
                  <ShoppingCart />
                  Add to cart
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>

        {(product.longDescription !== product.description ||
          product.specs.length > 0 ||
          product.nutrients.length > 0) && (
          <section aria-label="Product details" className="mt-10 max-w-4xl">
            <Accordion>
              <AccordionItem value="product-information">
                <AccordionTrigger className="px-4 py-5 text-base font-semibold sm:text-lg">
                  Product Information
                </AccordionTrigger>
                <AccordionContent className="px-4">
                  {product.longDescription &&
                    product.longDescription !== product.description && (
                      <p className="mb-5 leading-6 whitespace-pre-line text-muted-foreground">
                        {product.longDescription}
                      </p>
                    )}
                  {product.specs.length > 0 && (
                    <div className="mb-6">
                      <h3 className="mb-2 font-semibold">
                        Product specifications
                      </h3>
                      <dl className="divide-y">
                        {product.specs.map((spec) => (
                          <div
                            key={spec.label}
                            className="flex justify-between gap-4 py-3 text-sm"
                          >
                            <dt className="text-muted-foreground">
                              {spec.label}
                            </dt>
                            <dd className="text-right font-medium">
                              {spec.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                  {product.nutrients.length > 0 && (
                    <div className="overflow-x-auto">
                      <h3 className="mb-2 font-semibold">Nutrient content</h3>
                      <p className="mb-3 text-sm text-muted-foreground">
                        Typical values per serving.
                      </p>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Nutrient</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead className="text-right">
                              Daily value
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {product.nutrients.map((nutrient) => (
                            <TableRow key={nutrient.nutrient}>
                              <TableCell className="font-medium">
                                {nutrient.nutrient}
                              </TableCell>
                              <TableCell>{nutrient.amount}</TableCell>
                              <TableCell className="text-right">
                                {nutrient.dailyValue}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>
        )}

        {product.hasVideo && product.videoUrl && (
          <section className="mt-8">
            <Card className="overflow-hidden rounded-3xl py-0 shadow-none">
              <video
                controls
                preload="none"
                src={product.videoUrl}
                aria-label={`${product.name} video`}
                className="aspect-video w-full"
              />
              <CardHeader>
                <CardTitle>Learn more about {product.name}</CardTitle>
              </CardHeader>
            </Card>
          </section>
        )}
      </main>
      <StickyCartBar
        mode="product"
        quantity={quantity}
        onQuantityChange={setQuantity}
        onAddToCart={() => handleAddToCart(product)}
      />
      <div className="h-20 lg:hidden" />
    </div>
  )
}
