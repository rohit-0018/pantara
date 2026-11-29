// Posting many jobs from a spreadsheet (Plans doc, House: "bulk posting from a spreadsheet"; design/37 #21). Pure, shared by the browser,
// which shows each row read and why one cannot go, and the server, which posts each good row through jobs.post, so every check, cap and fee
// is the one a job posted by hand meets. Columns, in any order, named on the first line: title, description, field, price, currency,
// deadline (YYYY-MM-DD), done (the checks, separated by ";").

export const BULK_MAX = 100;
export const BULK_COLUMNS = ["title", "description", "field", "price", "currency", "deadline", "done"] as const;
export type BulkRow = { line: number; title: string; input?: { title: string; description: string; fieldId: string; price: string; currency: string; deadline: string | null; criteria: { text: string }[] }; error?: string };

/** CSV cells, quotes and doubled quotes inside them, commas and new lines inside quotes (as spreadsheets export). */
export function csvRows(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (q) { if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; continue; }
    if (c === '"') q = true; else if (c === ",") { row.push(cell); cell = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && s[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** "1,250.50" or "£1250" in minor units as text; null when it is not a price. */
export const toMinor = (v: string): string | null => {
  const t = v.replace(/[£$€,\s]/g, "");
  if (!/^\d{1,13}(\.\d{1,2})?$/.test(t)) return null;
  const [a, b = ""] = t.split(".");
  return String(BigInt(a!) * 100n + BigInt((b + "00").slice(0, 2)));
};

/** Each row read against the fields Pantara has (by code or name) and the currencies it takes; an error says which column and why. */
export function parseBulk(text: string, fields: { id: string; name: string }[], currencies: readonly string[], fallbackCurrency: string): { rows: BulkRow[]; error?: string } {
  const all = csvRows(text);
  if (!all.length) return { rows: [], error: "The file is empty." };
  const head = all[0]!.map((h) => h.trim().toLowerCase());
  const col = (n: string) => head.indexOf(n);
  if (col("title") < 0 || col("field") < 0 || col("price") < 0) return { rows: [], error: `The first line names the columns; it needs at least title, field and price (all: ${BULK_COLUMNS.join(", ")}).` };
  const body = all.slice(1);
  if (body.length > BULK_MAX) return { rows: [], error: `At most ${BULK_MAX} jobs at once; this file has ${body.length}.` };
  const today = new Date().toISOString().slice(0, 10);
  return { rows: body.map((r, i): BulkRow => {
    const get = (n: string) => (col(n) >= 0 ? (r[col(n)] ?? "").trim() : "");
    const title = get("title"), line = i + 2;
    if (title.length < 3) return { line, title, error: "title: give it a title (three letters or more)." };
    const f = get("field"), field = fields.find((x) => x.id.toLowerCase() === f.toLowerCase() || x.name.toLowerCase() === f.toLowerCase());
    if (!field) return { line, title, error: `field: "${f}" is not a field on Pantara.` };
    const price = toMinor(get("price"));
    if (!price || price === "0") return { line, title, error: "price: write a number more than zero, like 1250 or 1250.50." };
    const currency = (get("currency") || fallbackCurrency).toUpperCase();
    if (!currencies.includes(currency)) return { line, title, error: `currency: ${currency} is not one Pantara takes (${currencies.join(", ")}).` };
    const deadline = get("deadline") || null;
    if (deadline && (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || deadline <= today)) return { line, title, error: "deadline: a date after today, written YYYY-MM-DD." };
    const done = get("done").split(";").map((x) => x.trim()).filter(Boolean);
    return { line, title, input: { title: title.slice(0, 160), description: get("description").slice(0, 8000), fieldId: field.id, price, currency, deadline, criteria: (done.length ? done : [`Done: ${title}`]).slice(0, 20).map((text) => ({ text })) } };
  }) };
}
