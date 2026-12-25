const indian = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** Formats a price in crore: 0.75 → "₹75 L", 1.25 → "₹1.25 Cr". */
export function formatPrice(amountCr: number | null | undefined): string {
  const amount = Math.round(Math.max(0, Number(amountCr) || 0) * 100) / 100;
  return amount >= 1 ? `₹${indian.format(amount)} Cr` : `₹${indian.format(Math.round(amount * 100))} L`;
}
