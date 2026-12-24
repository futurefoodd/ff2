import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const addressSchema = z
  .object({
    full_name: z.string().trim().min(1, "Enter the recipient’s name.").max(120),
    phone: z
      .string()
      .trim()
      .max(25)
      .regex(/^\+?[\d ()-]+$/, "Enter a phone number.")
      .refine(
        (value) => value.replace(/\D/g, "").length >= 7,
        "Include at least 7 digits."
      ),
    address_line_1: z
      .string()
      .trim()
      .min(1, "Enter a street address.")
      .max(200),
    address_line_2: z.string().trim().max(200),
    city: z.string().trim().min(1, "Enter a city.").max(100),
    state: z.string().trim().min(1, "Enter a state.").max(100),
    postal_code: z.string().trim().min(1, "Enter a postcode.").max(20),
    country_code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2}$/, "Use a two-letter country code."),
  })
  .refine(
    (address) =>
      address.country_code !== "MY" || /^\d{5}$/.test(address.postal_code),
    {
      path: ["postal_code"],
      message: "Enter a five-digit Malaysian postcode.",
    }
  )
type AddressForm = z.infer<typeof addressSchema>

const fields: [keyof AddressForm, string, string][] = [
  ["full_name", "Recipient name", "name"],
  ["phone", "Phone number", "tel"],
  ["address_line_1", "Street address", "address-line1"],
  ["address_line_2", "Unit, floor or building (optional)", "address-line2"],
  ["city", "City", "address-level2"],
  ["state", "State", "address-level1"],
  ["postal_code", "Postcode", "postal-code"],
  ["country_code", "Country code", "country"],
]

export function DeliveryAddressForm({
  onSave,
  onBack,
}: {
  onSave: (address: AddressForm) => Promise<void>
  onBack: () => void
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AddressForm>({
    resolver: zodResolver(addressSchema),
    defaultValues: { country_code: "MY" },
  })

  async function saveAddress(values: AddressForm) {
    try {
      await onSave(values)
    } catch {
      setError("root", {
        message:
          "Could not save this address. Check your details and try again.",
      })
    }
  }

  return (
    <form
      onSubmit={handleSubmit(saveAddress)}
      className="grid grid-cols-2 gap-4"
      noValidate
    >
      {fields.map(([name, label, autoComplete]) => (
        <div
          key={name}
          className={`min-w-0 space-y-2 ${name.startsWith("address_") ? "col-span-2" : "col-span-2 sm:col-span-1"}`}
        >
          <Label htmlFor={name}>{label}</Label>
          <Input
            id={name}
            autoComplete={autoComplete}
            type={name === "phone" ? "tel" : "text"}
            aria-invalid={!!errors[name]}
            aria-describedby={errors[name] ? name + "-error" : undefined}
            required={name !== "address_line_2"}
            {...register(name)}
          />
          {errors[name] && (
            <p id={name + "-error"} className="text-sm text-destructive">
              {errors[name].message}
            </p>
          )}
        </div>
      ))}
      {errors.root && (
        <p role="alert" className="col-span-2 text-sm text-destructive">
          {errors.root.message}
        </p>
      )}
      <div className="col-span-2 mt-2 flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isSubmitting}
        >
          Back
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save and use address"}
        </Button>
      </div>
    </form>
  )
}
