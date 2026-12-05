/** PO-2026-000001 style numbers: prefix-year-zero-padded sequence. */
export function formatDocNumber(
  prefix: string,
  year: number,
  n: number,
): string {
  return `${prefix}-${year}-${String(n).padStart(6, '0')}`;
}

/** Next sequence number from an existing row count (count + 1). */
export function nextDocNumber(prefix: string, count: number): string {
  return formatDocNumber(prefix, new Date().getFullYear(), count + 1);
}
