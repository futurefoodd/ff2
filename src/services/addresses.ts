import { getSupabaseClient } from "@/lib/supabase"
import type { Tables } from "@/types/supabase.generated"

export type Address = Tables<"addresses">
export type NewAddress = Omit<Address, "id" | "user_id" | "created_at">

export async function getDeliveryAddresses(userId: string): Promise<Address[]> {
  const { data: addresses, error } = await getSupabaseClient()
    .from("addresses")
    .select()
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
  if (error) throw error
  return addresses
}

export async function createDeliveryAddress(
  address: NewAddress
): Promise<Address> {
  const { data: createdAddress, error } = await getSupabaseClient()
    .from("addresses")
    .insert({ ...address, address_line_2: address.address_line_2 || null })
    .select()
    .single()
  if (error) throw error
  return createdAddress
}
