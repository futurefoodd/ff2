import { TicketPercent, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface VoucherControls {
  onVoucherChange: (code: string) => void
  onApplyVoucher: () => void
  onRemoveVoucher: () => void
  voucherInput: string
  appliedVoucherCode?: string
}

interface VoucherInputProps extends VoucherControls {
  isFetchingQuote: boolean
  isSubmittingCheckout: boolean
  selectedItemCount: number
  discountPercent?: number
  voucherError: string | null
}

export function VoucherInput({
  voucherInput,
  appliedVoucherCode,
  isFetchingQuote,
  isSubmittingCheckout,
  selectedItemCount,
  discountPercent = 0,
  voucherError,
  onVoucherChange,
  onApplyVoucher,
  onRemoveVoucher,
}: VoucherInputProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor="voucher">
        <TicketPercent className="size-4" />
        Voucher or credit code
      </Label>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          onApplyVoucher()
        }}
      >
        <Input
          id="voucher"
          placeholder="Enter code"
          maxLength={100}
          value={voucherInput}
          autoComplete="off"
          disabled={
            !!appliedVoucherCode || isFetchingQuote || isSubmittingCheckout
          }
          aria-invalid={!!voucherError}
          aria-describedby="voucher-message"
          onChange={(event) => {
            onVoucherChange(event.target.value)
          }}
        />
        {appliedVoucherCode ? (
          <Button
            type="button"
            variant="outline"
            disabled={isSubmittingCheckout}
            onClick={onRemoveVoucher}
          >
            <X />
            Remove
          </Button>
        ) : (
          <Button
            type="submit"
            variant="outline"
            disabled={
              !voucherInput.trim() ||
              !selectedItemCount ||
              isFetchingQuote ||
              isSubmittingCheckout
            }
          >
            {isFetchingQuote ? "Checking…" : "Apply"}
          </Button>
        )}
      </form>
      <p
        id="voucher-message"
        role="status"
        className={
          voucherError ? "text-sm text-destructive" : "text-sm text-emerald-700"
        }
      >
        {voucherError ||
          (appliedVoucherCode && discountPercent > 0
            ? discountPercent + "% discount applied"
            : "")}
      </p>
    </div>
  )
}
