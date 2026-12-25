import { useState } from "react"
import type { CartItem } from "@/types/cart"

export function useCartSelection(
  items: CartItem[],
  initialDeselectedSlugs: string[] = []
) {
  const [deselectedSlugs, setDeselectedSlugs] = useState(initialDeselectedSlugs)
  const selectedItems = items.filter(
    (item) => !deselectedSlugs.includes(item.slug)
  )
  const selectedItemCount = selectedItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  )
  const isAllSelected =
    items.length > 0 && selectedItems.length === items.length

  const toggleItem = (slug: string) => {
    setDeselectedSlugs((current) =>
      current.includes(slug)
        ? current.filter((currentSlug) => currentSlug !== slug)
        : [...current, slug]
    )
  }

  function toggleAll() {
    setDeselectedSlugs(isAllSelected ? items.map((item) => item.slug) : [])
  }

  return {
    selectedItems,
    selectedItemCount,
    deselectedSlugs,
    isAllSelected,
    toggleItem,
    toggleAll,
  }
}
