/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, type ReactNode } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { AuthContext } from "@/contexts/auth-context"
import { applyCartChange, cartKey, loadCart } from "@/services/cart"
import type { CartChange, CartItem, CartProduct } from "@/types/cart"

type CartContextValue = {
  items: CartItem[]
  itemCount: number
  isLoading: boolean
  isSaving: boolean
  isError: boolean
  retry: () => void
  addItem: (product: CartProduct, quantity?: number) => Promise<void>
  updateQuantity: (productId: string, quantity: number) => void
}

const CartContext = createContext<CartContextValue | undefined>(undefined)

export function CartProvider({ children }: { children: ReactNode }) {
  const userId = useContext(AuthContext)?.user?.id
  const queryClient = useQueryClient()
  const queryKey = cartKey(userId)
  const cartQuery = useQuery({
    queryKey,
    queryFn: () => loadCart(userId),
    gcTime: 0,
    retry: 1,
  })
  const cartMutation = useMutation({
    scope: { id: queryKey.join(":") },
    mutationFn: (change: CartChange) => applyCartChange(userId, change),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })
  const items = cartQuery.data ?? []
  const value: CartContextValue = {
    items,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    isLoading: cartQuery.isPending,
    isSaving: cartMutation.isPending,
    isError: cartQuery.isError,
    retry: () => void cartQuery.refetch(),
    addItem: (product, quantity = 1) =>
      cartMutation.mutateAsync({ type: "add", product, quantity }),
    updateQuantity: (productId, quantity) =>
      cartMutation.mutate(
        { type: "set", productId, quantity },
        {
          onError: () =>
            toast.error("Could not update your cart. Please try again."),
        }
      ),
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error("useCart must be used within a CartProvider")
  return context
}
