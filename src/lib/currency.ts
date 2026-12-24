export const formatPrice = (amountMinor?: number) =>
  amountMinor === undefined ? "—" : "RM " + (amountMinor / 100).toFixed(2)
