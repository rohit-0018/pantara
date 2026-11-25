// Word, Excel and PowerPoint files from a model's JSON spec (Studio as Claude, 2026-11-26). Pure: no database, no network.
import { z } from "zod";
import { AlignmentType, Document, HeadingLevel, LevelFormat, Packer, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import ExcelJS from "exceljs";
import PptxGenJS from "pptxgenjs";

export type OfficeKind = "docx" | "xlsx" | "pptx";
export type OfficeFile = { ok: true; bytes: Buffer; mime: string; ext: OfficeKind } | { ok: false; says: string };

const INK = "1B1420";
const BRAND = "FF4D2E";
const SPEC_MAX = 1_000_000;
const MIME: Record<OfficeKind, string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const text = (max: number) => z.string().trim().min(1).max(max);
const items = z.array(text(1000)).min(1).max(60);
const grid = (cols: number, rows: number) => z.object({ header: z.array(text(200)).min(1).max(cols), rows: z.array(z.array(z.string().max(1000)).max(cols)).max(rows) })
  .refine((t) => t.rows.every((r) => r.length <= t.header.length), "a table row has more cells than its header");

export const DocSpec = z.object({
  title: text(200), subtitle: text(300).optional(),
  blocks: z.array(z.discriminatedUnion("type", [
    z.object({ type: z.literal("heading"), level: z.union([z.literal(1), z.literal(2), z.literal(3)]), text: text(200) }),
    z.object({ type: z.literal("paragraph"), text: text(5000) }),
    z.object({ type: z.literal("bullets"), items }),
    z.object({ type: z.literal("numbered"), items }),
    z.object({ type: z.literal("table"), table: grid(12, 200) }),
  ])).min(1).max(500),
}).strict();

// external workbooks, links, macros and DDE: a downloaded sheet must not reach outside itself when opened
const FORMULA_BAD = /[[\]|\\]|https?:|\b(WEBSERVICE|HYPERLINK|CALL|REGISTER(\.ID)?|EXEC|FILTERXML|IMPORT\w*|RTD|DDE\w*|INFO|CELL|EVALUATE)\s*\(/i;
// only these functions: a list of bad ones misses IMAGE, INDIRECT and whatever Excel adds next (security review 2026-11-26)
const FORMULA_OK = new Set("SUM SUMIF SUMIFS SUMPRODUCT PRODUCT AVERAGE AVERAGEIF AVERAGEIFS MEDIAN MIN MAX LARGE SMALL COUNT COUNTA COUNTBLANK COUNTIF COUNTIFS IF IFS IFERROR AND OR NOT TRUE FALSE ROUND ROUNDUP ROUNDDOWN ABS INT MOD POWER SQRT CEILING FLOOR PMT IPMT PPMT NPV XNPV IRR XIRR FV PV RATE NPER DATE EDATE EOMONTH YEAR MONTH DAY DAYS NETWORKDAYS VLOOKUP HLOOKUP XLOOKUP INDEX MATCH CHOOSE RANK PERCENTILE TEXT CONCAT LEFT RIGHT MID LEN UPPER LOWER TRIM".split(" "));
const safeFormula = (f: string) => !FORMULA_BAD.test(f) && !/"[^"]*(:|\/\/|www\.)[^"]*"/.test(f) && [...f.matchAll(/([A-Za-z_][A-Za-z0-9_.]*)\s*\(/g)].every((m) => FORMULA_OK.has(m[1]!.toUpperCase()));
const Formula = z.object({ f: z.string().trim().max(500).refine((f) => f.startsWith("=") && f.length > 1 && safeFormula(f), "a formula must start with = and use only common functions inside this workbook") }).strict();
const Cell = z.union([z.string().max(2000), z.number().finite(), z.null(), Formula]);
const FORMATS = { text: "@", number: "#,##0.00", currency_gbp: '"£"#,##0.00;-"£"#,##0.00', currency_usd: '"$"#,##0.00;-"$"#,##0.00', percent: "0.0%", date: "yyyy-mm-dd" } as const;

export const SheetSpec = z.object({
  sheets: z.array(z.object({
    name: z.string().trim().min(1).max(31).regex(/^[^[\]:*?/\\']+$/, "a sheet name may not use [ ] : * ? / \\ or '"),
    columns: z.array(z.object({ header: text(200), width: z.number().min(4).max(80).optional(), format: z.enum(Object.keys(FORMATS) as [keyof typeof FORMATS]).optional() }).strict()).min(1).max(40),
    rows: z.array(z.array(Cell)).max(2000),
  }).strict().refine((s) => s.rows.every((r) => r.length <= s.columns.length), "a row has more cells than the sheet has columns")).min(1).max(12),
}).strict()
  .refine((w) => new Set(w.sheets.map((s) => s.name.toLowerCase())).size === w.sheets.length, "two sheets share a name")
  .refine((w) => w.sheets.reduce((n, s) => n + s.rows.length * s.columns.length, 0) <= 60_000, "the workbook has more than 60,000 cells");

export const DeckSpec = z.object({
  title: text(150), subtitle: text(300).optional(), accent: z.string().regex(/^#?[0-9a-fA-F]{6}$/).optional(),
  slides: z.array(z.object({
    title: text(150), layout: z.enum(["bullets", "two_column", "big_number", "quote"]).default("bullets"),
    bullets: z.array(text(300)).max(8).optional(), right: z.array(text(300)).max(8).optional(),
    figure: text(24).optional(), quote: text(600).optional(), by: text(120).optional(),
    table: grid(8, 15).optional(), notes: text(3000).optional(),
  }).strict()).min(1).max(40),
}).strict();

export type DocSpec = z.infer<typeof DocSpec>;
export type SheetSpec = z.infer<typeof SheetSpec>;
export type DeckSpec = z.infer<typeof DeckSpec>;

/** "a **bold** word" → runs, bold where the model put ** around it. */
const runs = (s: string) => s.split(/\*\*(.+?)\*\*/).flatMap((t, i) => (t ? [new TextRun({ text: t, bold: i % 2 === 1 })] : []));

function docTable(t: { header: string[]; rows: string[][] }) {
  const row = (cells: string[], head: boolean) => new TableRow({ tableHeader: head, children: t.header.map((_, i) => new TableCell({
    shading: head ? { type: ShadingType.CLEAR, color: "auto", fill: "F3F0F5" } : undefined,
    children: [new Paragraph({ children: [new TextRun({ text: cells[i] ?? "", bold: head })] })],
  })) });
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [row(t.header, true), ...t.rows.map((r) => row(r, false))] });
}

async function docx(spec: DocSpec): Promise<Buffer> {
  const HEADINGS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3];
  let list = 0;
  const body = spec.blocks.flatMap((b): (Paragraph | Table)[] => {
    if (b.type === "heading") return [new Paragraph({ heading: HEADINGS[b.level - 1], children: runs(b.text) })];
    if (b.type === "paragraph") return [new Paragraph({ children: runs(b.text), spacing: { after: 120 } })];
    if (b.type === "table") return [docTable(b.table), new Paragraph({})];
    const instance = ++list; // each numbered list starts again at 1
    return b.items.map((t) => new Paragraph({ children: runs(t), ...(b.type === "bullets" ? { bullet: { level: 0 } } : { numbering: { reference: "numbered", level: 0, instance } }) }));
  });
  const doc = new Document({
    creator: "Pantara", title: spec.title,
    styles: { default: { document: { run: { font: "Arial", size: 22, color: INK } } } },
    numbering: { config: [{ reference: "numbered", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.START, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] },
    sections: [{ children: [
      new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(spec.title)] }),
      ...(spec.subtitle ? [new Paragraph({ children: [new TextRun({ text: spec.subtitle, italics: true })], spacing: { after: 240 } })] : []),
      ...body,
    ] }],
  });
  return Packer.toBuffer(doc);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

async function xlsx(spec: SheetSpec): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Pantara";
  for (const s of spec.sheets) {
    const ws = wb.addWorksheet(s.name, { views: [{ state: "frozen", ySplit: 1 }] });
    ws.columns = s.columns.map((c) => ({ header: c.header, width: c.width ?? Math.min(50, Math.max(10, c.header.length + 2, ...s.rows.map((r) => String(typeof r[s.columns.indexOf(c)] === "object" ? "" : r[s.columns.indexOf(c)] ?? "").length + 2))), style: c.format ? { numFmt: FORMATS[c.format] } : {} }));
    ws.getRow(1).font = { bold: true };
    s.rows.forEach((r, ri) => r.forEach((v, ci) => {
      const cell = ws.getCell(ri + 2, ci + 1);
      const date = s.columns[ci]?.format === "date" && typeof v === "string" ? ISO_DATE.test(v) && !Number.isNaN(Date.parse(v)) : false;
      if (v === null) return;
      if (typeof v === "object") cell.value = { formula: v.f.slice(1) };
      else if (date) cell.value = new Date(`${v as string}T00:00:00Z`);
      else cell.value = v;
      if (typeof v === "string" && /^[=+\-@\t\r]/.test(v)) cell.numFmt = "@"; // formula injection: text that looks like a formula stays text (CSV export too)
    }));
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

async function pptx(spec: DeckSpec): Promise<Buffer> {
  const accent = (spec.accent ?? BRAND).replace("#", "").toUpperCase();
  const p = new PptxGenJS();
  p.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in, 16:9
  p.title = spec.title;
  p.company = "Pantara";
  const font = { fontFace: "Arial", color: INK };
  const first = p.addSlide();
  first.addShape(p.ShapeType.rect, { x: 0, y: 0, w: 0.25, h: 7.5, fill: { color: accent } });
  first.addText(spec.title, { ...font, x: 0.9, y: 2.4, w: 11.5, h: 1.6, fontSize: 44, bold: true, valign: "bottom" });
  if (spec.subtitle) first.addText(spec.subtitle, { ...font, x: 0.9, y: 4.1, w: 11.5, h: 1, fontSize: 20, color: "5A5060", valign: "top" });
  const list = (b: string[]) => b.map((t) => ({ text: t, options: { bullet: true, breakLine: true } }));
  for (const s of spec.slides) {
    const sl = p.addSlide();
    sl.addShape(p.ShapeType.rect, { x: 0.6, y: 1.35, w: 1.2, h: 0.06, fill: { color: accent } });
    sl.addText(s.title, { ...font, x: 0.6, y: 0.4, w: 12.1, h: 0.9, fontSize: 30, bold: true, valign: "bottom" });
    const bullets = s.bullets ?? [];
    const body = { ...font, fontSize: 18, valign: "top" as const, paraSpaceAfter: 8 };
    const below = s.table ? 3.2 : 5.6;
    if (s.layout === "big_number" && s.figure) {
      sl.addText(s.figure, { ...font, x: 0.6, y: 1.7, w: 12.1, h: 2.2, fontSize: 96, bold: true, color: accent });
      if (bullets.length) sl.addText(list(bullets), { ...body, x: 0.6, y: 4, w: 12.1, h: 3 });
    } else if (s.layout === "quote" && s.quote) {
      sl.addText(`“${s.quote}”`, { ...font, x: 1.2, y: 1.8, w: 11, h: 3.4, fontSize: 28, italic: true, valign: "middle" });
      if (s.by) sl.addText(`— ${s.by}`, { ...font, x: 1.2, y: 5.3, w: 11, h: 0.6, fontSize: 16, color: accent });
    } else if (s.layout === "two_column") {
      if (bullets.length) sl.addText(list(bullets), { ...body, x: 0.6, y: 1.7, w: 5.9, h: below });
      if (s.right?.length) sl.addText(list(s.right), { ...body, x: 6.8, y: 1.7, w: 5.9, h: below });
    } else if (bullets.length) sl.addText(list(bullets), { ...body, x: 0.6, y: 1.7, w: 12.1, h: below });
    if (s.table) {
      const head = s.table.header.map((h) => ({ text: h, options: { bold: true, color: "FFFFFF", fill: { color: accent } } }));
      const rows = s.table.rows.map((r) => s.table!.header.map((_, i) => ({ text: r[i] ?? "" })));
      sl.addTable([head, ...rows], { x: 0.6, y: bullets.length || s.right?.length ? 5 : 1.7, w: 12.1, fontFace: "Arial", fontSize: 12, color: INK, border: { type: "solid", pt: 0.5, color: "D9D3DE" }, autoPage: false });
    }
    if (s.notes) sl.addNotes(s.notes);
  }
  return (await p.write({ outputType: "nodebuffer" })) as Buffer;
}

const SPECS = { docx: DocSpec, xlsx: SheetSpec, pptx: DeckSpec } as const;
const NAMES: Record<OfficeKind, string> = { docx: "Word document", xlsx: "spreadsheet", pptx: "slide deck" };

/** A model's spec → the file's bytes, or a sentence saying why not; never throws on bad model output. */
export async function renderOffice(kind: OfficeKind, spec: unknown): Promise<OfficeFile> {
  if (!(kind in SPECS)) return { ok: false, says: `There is no file kind "${String(kind)}".` };
  let size = 0;
  try { size = JSON.stringify(spec)?.length ?? 0; } catch { return { ok: false, says: `The ${NAMES[kind]} could not be read.` }; }
  if (size > SPEC_MAX) return { ok: false, says: `The ${NAMES[kind]} is too large to make (over ${SPEC_MAX.toLocaleString("en-GB")} characters).` };
  const parsed = SPECS[kind].safeParse(spec);
  if (!parsed.success) {
    const i = parsed.error.issues[0]!;
    return { ok: false, says: `The ${NAMES[kind]} could not be made: ${i.path.length ? `${i.path.join(".")}: ` : ""}${i.message}.` };
  }
  try {
    const bytes = kind === "docx" ? await docx(parsed.data as DocSpec) : kind === "xlsx" ? await xlsx(parsed.data as SheetSpec) : await pptx(parsed.data as DeckSpec);
    return { ok: true, bytes, mime: MIME[kind], ext: kind };
  } catch {
    return { ok: false, says: `The ${NAMES[kind]} could not be made from that content.` };
  }
}

export const OFFICE_SPEC_HINT: Record<OfficeKind, string> = {
  docx: `Return only JSON: {"title": string, "subtitle"?: string, "blocks": Block[]} where Block is {"type":"heading","level":1|2|3,"text":string} | {"type":"paragraph","text":string} (**bold** allowed) | {"type":"bullets","items":string[]} | {"type":"numbered","items":string[]} | {"type":"table","table":{"header":string[] (≤12),"rows":string[][] (≤200)}}. At most 500 blocks.`,
  xlsx: `Return only JSON: {"sheets": [{"name": string (≤31 chars, none of []:*?/\\'), "columns": [{"header": string, "width"?: number, "format"?: "text"|"number"|"currency_gbp"|"currency_usd"|"percent"|"date"}], "rows": Cell[][]}]} where Cell is a string, a number, null, or {"f":"=B2*C2"} for a formula. Use formulas for every total, subtotal and derived figure so the model stays live (e.g. {"f":"=SUM(B2:B13)"}); row 1 is the header, so data starts at row 2. Percent cells hold fractions (0.2 for 20%); dates are YYYY-MM-DD. Formulas reference only this workbook (Sheet2!A1 is fine); no links, external files or HYPERLINK/WEBSERVICE. At most 12 sheets, 40 columns, 2000 rows.`,
  pptx: `Return only JSON: {"title": string, "subtitle"?: string, "slides": Slide[]} where Slide is {"title": string, "layout"?: "bullets"|"two_column"|"big_number"|"quote", "bullets"?: string[] (≤8, short), "right"?: string[] (two_column's right side), "figure"?: string (big_number, e.g. "£1.2m"), "quote"?: string, "by"?: string, "table"?: {"header": string[] (≤8), "rows": string[][] (≤15)}, "notes"?: string (speaker notes)}. The title slide is made from title and subtitle; at most 40 slides.`,
};

const DECK = /\b(pitch deck|investor deck|deck|slides?|slide ?show|presentation)\b/i;
const PROSE = /\b(business plan|proposal|contract( draft)?|letter|policy|handbook)\b/i;
const SHEET = /\b(financial model|budget|forecast|cash ?flow|p ?& ?l|profit and loss|pricing (sheet|table)|spreadsheet|tracker)\b/i;
const DOC = /\b(report|document)\b/i;
const KINDS: Record<string, OfficeKind> = { "financial model": "xlsx", "business plan": "docx", "research report": "docx" };

/** Pure guess at the office file a piece should come as, from its title then its AI kind; null when it is not clearly one. */
export function officeKindFor(title: string, kind: string): OfficeKind | null {
  return DECK.test(title) ? "pptx" : PROSE.test(title) ? "docx" : SHEET.test(title) ? "xlsx" : DOC.test(title) ? "docx" : KINDS[kind] ?? null;
}
