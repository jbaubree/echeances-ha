/** Date / status / amount formatting helpers (French locale). */

/** Parse an ISO "YYYY-MM-DD" into a Date at local midnight. */
function parseIsoDate(iso: string): Date {
  return new Date(`${iso}T00:00:00`);
}

/** DD/MM/YYYY (French short date). */
export function formatDateFR(iso: string): string {
  return parseIsoDate(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Days between `isoDate` and today (today-local midnight). Negative = overdue. */
export function daysUntil(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = parseIsoDate(iso);
  const ms = due.getTime() - today.getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export type StatusSeverity = "overdue" | "imminent" | "upcoming" | "future";

/** Pick a severity bucket from a delta in days. */
export function severityFromDelta(delta: number): StatusSeverity {
  if (delta < 0) return "overdue";
  if (delta <= 7) return "imminent";
  if (delta <= 30) return "upcoming";
  return "future";
}

/** Short label for the status chip. "J-N" convention: N days before the due date. */
export function statusLabel(delta: number): string {
  if (delta < 0) return `Retard ${-delta}j`;
  if (delta === 0) return "Aujourd'hui";
  return `J-${delta}`;
}

/** Format an amount in euros, French style ("420,50 €" / "1 234,00 €"). null → "". */
export function formatAmount(amount: number | null): string {
  if (amount == null) return "";
  return amount.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
