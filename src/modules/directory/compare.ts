// Shortlisted companies side by side (status report 2026-12-11, B17). Pure: which ones are compared, and what each row says, from rows the
// visibility resolver has already redacted: what a company keeps private reads "Private", never blank and never guessed.
export const COMPARE_MAX = 4;
/** The handles compared: those the address names that are on the list, else the first three. */
export function comparing(asked: string | undefined, handles: string[]): string[] {
  if (asked === undefined) return handles.slice(0, 3);
  return [...new Set(asked.split(","))].filter((h) => handles.includes(h)).slice(0, COMPARE_MAX);
}
/** The handles asked for past the first four, which the comparison leaves out (QA 2026-12-11: a fifth was dropped silently). */
export function leftOut(asked: string | undefined, handles: string[]): string[] {
  return asked === undefined ? [] : [...new Set(asked.split(","))].filter((h) => handles.includes(h)).slice(COMPARE_MAX);
}
export function toggled(on: string[], handle: string): string[] { return on.includes(handle) ? on.filter((h) => h !== handle) : on.length >= COMPARE_MAX ? on : [...on, handle]; }

export type Compared = { handle: string; name: string; score: number | null; deliveries: number; trade: string | null; location: string | null; size: string | null; fields: string[]; available: boolean | null; hidden: readonly string[] };
export type CompareRow = { label: string; cells: string[]; /** the columns with the most, where more is better and they differ */ best: number[] };
export function compareRows(cs: Compared[], fieldName: (id: string) => string): CompareRow[] {
  const said = (c: Compared, key: string, v: string | null | undefined) => (c.hidden.includes(key) ? "Private" : v || "Not said");
  const most = (ns: (number | null)[]) => { const known = ns.filter((n): n is number => n !== null); const top = Math.max(...known); return new Set(known).size > 1 ? ns.flatMap((n, i) => (n === top ? [i] : [])) : []; };
  return [
    { label: "Score", cells: cs.map((c) => (c.score === null ? "Private" : `${c.score} of 100`)), best: most(cs.map((c) => c.score)) },
    { label: "Jobs delivered", cells: cs.map((c) => c.deliveries.toLocaleString("en-GB")), best: most(cs.map((c) => c.deliveries)) },
    { label: "Available now", cells: cs.map((c) => (c.available ? "Yes" : "Not said")), best: [] },
    { label: "Works in", cells: cs.map((c) => said(c, "fields", c.fields.map(fieldName).join(", "))), best: [] },
    { label: "Trade", cells: cs.map((c) => said(c, "trade", c.trade)), best: [] },
    { label: "Where", cells: cs.map((c) => said(c, "location", c.location)), best: [] },
    { label: "People", cells: cs.map((c) => said(c, "size", c.size)), best: [] },
  ];
}
