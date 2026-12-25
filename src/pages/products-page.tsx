import { ImageIcon } from "lucide-react"
import { Link } from "react-router-dom"
import { ProductsSkeleton } from "@/components/product-skeletons"
import { Button } from "@/components/ui/button"
import { useProducts } from "@/hooks/use-products"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

function ProductImagePlaceholder({ productName }: { productName: string }) {
  return (
    <div className="grid aspect-[3/4] place-items-center bg-muted/30">
      <span className="flex flex-col items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        <ImageIcon className="size-7" />
        {productName} image
      </span>
    </div>
  )
}

export function ProductsPage() {
  const { data, isPending, error, refetch, isFetching } = useProducts()
  const products = data ?? []

  return (
    <div className="min-h-svh bg-background">
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-12 lg:py-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-primary uppercase sm:text-sm">
            Products
          </p>
        </div>

        {isPending ? (
          <ProductsSkeleton />
        ) : error && data === undefined ? (
          <div className="mt-12 space-y-4">
            <p className="text-destructive" role="alert">
              Unable to load products. Please try again.
            </p>
            <Button onClick={() => void refetch()} disabled={isFetching}>
              Try again
            </Button>
          </div>
        ) : products.length === 0 ? (
          <p className="mt-12 text-muted-foreground">
            No products are available right now.
          </p>
        ) : (
          <section
            aria-label="Product listing"
            className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-4"
          >
            {products.map((product) => (
              <Link
                key={product.id}
                to={`/products/${product.slug}`}
                className="group block focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <Card className="h-full gap-0 rounded-none py-0 shadow-none ring-0">
                  {product.image ? (
                    <img
                      src={product.image.url}
                      alt={product.image.alt || product.name}
                      className="aspect-[3/4] w-full bg-muted/20 object-cover transition-opacity group-hover:opacity-90"
                    />
                  ) : (
                    <ProductImagePlaceholder productName={product.name} />
                  )}
                  <CardHeader className="gap-1 px-0 pt-3">
                    <CardTitle className="text-base leading-5 font-semibold">
                      {product.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-0 pt-1">
                    <CardDescription className="mt-1 line-clamp-2 text-sm leading-5">
                      {product.description}
                    </CardDescription>
                    <p className="text-sm font-medium">
                      RM {product.price.toFixed(2)}
                    </p>
                    
                  </CardContent>
                </Card>
              </Link>
            ))}
          </section>
        )}
      </main>
    </div>
  )
}
