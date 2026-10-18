// One CSV cell writer for every export (work, network, prices). A cell a spreadsheet would read as a formula (= + - @, a tab or a
// carriage return first) gets a leading ' so it opens as text: a counterparty's job title cannot run in the member's Excel (24 A-7).
// A plain number ("-7200.00", "12") is left as it is; it cannot be a formula and a spreadsheet must still add it up.
const NUMBER = /^-?\d+(\.\d+)?$/;
const FORMULA = /^[=+\-@\t\r]/;

export function csvCell(v: unknown): string {
  const s = String(v ?? "");
  const safe = FORMULA.test(s) && !NUMBER.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const csvRow = (cells: unknown[]): string => cells.map(csvCell).join(",");

/** Minor units as a plain decimal a spreadsheet adds up: 720000 → "7200.00". Every export writes money this way, the currency in its own column or header (24 T-9). */
export function csvMoney(minor: bigint | number | string): string {
  const n = BigInt(minor); const abs = n < 0n ? -n : n;
  return `${n < 0n ? "-" : ""}${abs / 100n}.${(abs % 100n).toString().padStart(2, "0")}`;
}
