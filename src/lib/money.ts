const number = new Intl.NumberFormat("en-SG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Formats integer cents as "S$24.00" (consistent across server and browser locales). */
export function formatMoney(cents: number): string {
  return `S$${number.format(cents / 100)}`;
}

/** HitPay expects decimal amounts as strings, e.g. "24.00". */
export function centsToDecimal(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** Compact form for big display numbers: "S$40", or "S$40.50" when there are cents. */
export function formatMoneyShort(cents: number): string {
  return cents % 100 === 0 ? `S$${cents / 100}` : formatMoney(cents);
}
