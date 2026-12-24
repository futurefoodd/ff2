import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  createDeliveryAddress,
  getDeliveryAddresses,
  type Address,
} from "@/services/addresses"

export function useDeliveryAddresses(
  userId: string | undefined,
  shouldLoad: boolean
) {
  const queryClient = useQueryClient()
  const queryKey = ["addresses", userId]
  const addresses = useQuery({
    queryKey,
    enabled: !!userId && shouldLoad,
    gcTime: 0,
    retry: false,
    queryFn: () => (userId ? getDeliveryAddresses(userId) : []),
  })
  const addAddress = useMutation({
    mutationFn: createDeliveryAddress,
    onSuccess: (address) => {
      queryClient.setQueryData<Address[]>(queryKey, (previous) => [
        address,
        ...(previous ?? []),
      ])
    },
  })

  return { addresses, saveAddress: addAddress.mutateAsync }
}
