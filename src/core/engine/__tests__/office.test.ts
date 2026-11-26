// Studio as Claude (2026-11-26): Word, Excel and PowerPoint files from a model's spec. Pure: no database, no network.
import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import { renderOffice, officeKindFor, OFFICE_SPEC_HINT } from "../office";

const made = async (kind: "docx" | "xlsx" | "pptx", spec: unknown) => {
  const r = await renderOffice(kind, spec);
  if (!r.ok) throw new Error(r.says);
  expect(r.bytes.subarray(0, 2).toString()).toBe("PK");
  return r;
};
const sheet = (rows: unknown[][], columns: unknown[] = [{ header: "Item" }, { header: "Price", format: "currency_gbp" }]) => ({ sheets: [{ name: "Model", columns, rows }] });

describe("renderOffice", () => {
  it("makes a Word document with its title, a bold run, lists and a table", async () => {
    const r = await made("docx", { title: "Bakery business plan", subtitle: "Year one", blocks: [
      { type: "heading", level: 1, text: "Summary" }, { type: "paragraph", text: "We sell **sourdough** daily." },
      { type: "bullets", items: ["Bread", "Cakes"] }, { type: "numbered", items: ["Lease", "Fit out"] },
      { type: "table", table: { header: ["Month", "Sales"], rows: [["Jan", "£4,000"]] } },
    ] });
    expect(r.mime).toContain("wordprocessingml");
    const xml = await (await JSZip.loadAsync(r.bytes)).file("word/document.xml")!.async("string");
    expect(xml).toContain("Bakery business plan");
    expect(xml).toMatch(/<w:b\/>.*sourdough/s);
    expect(xml).toContain("£4,000");
  });

  it("makes a workbook whose formulas stay live, with number formats, a frozen bold header", async () => {
    const r = await made("xlsx", sheet([["Flour", 12.5, "2027-01-31"], ["Total", { f: "=SUM(B2:B2)" }, "soon"]], [{ header: "Item" }, { header: "Price", format: "currency_gbp" }, { header: "Due", format: "date" }]));
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(r.bytes as unknown as ArrayBuffer);
    const ws = wb.getWorksheet("Model")!;
    expect(ws.getCell("B3").formula).toBe("SUM(B2:B2)");
    expect(ws.getCell("B2").numFmt).toContain("£");
    expect(ws.getCell("A1").font?.bold).toBe(true);
    expect(ws.getCell("C2").value).toEqual(new Date("2027-01-31T00:00:00Z"));
    expect(ws.getCell("C3").value).toBe("soon");
    expect(ws.views[0]).toMatchObject({ state: "frozen", ySplit: 1 });
  });

  it("keeps text that looks like a formula as text", async () => {
    const r = await made("xlsx", sheet([["=cmd|' /C calc'!A0", 1]]));
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(r.bytes as unknown as ArrayBuffer);
    const cell = wb.getWorksheet("Model")!.getCell("A2");
    expect(cell.type).toBe(ExcelJS.ValueType.String);
    expect(cell.value).toBe("=cmd|' /C calc'!A0");
    expect(cell.numFmt).toBe("@");
  });

  it.each(['=WEBSERVICE("http://x.test")', "=HYPERLINK(\"https://x.test\",\"go\")", "=[book.xlsx]Sheet1!A1", "=cmd|' /C calc'!A0", "=CALL(\"kernel32\")", "SUM(A1)", '=IMAGE("x.test/a.png")', "=INDIRECT(A1)", '=ENCODEURL(A1)&"x"', '=SUM(A1)&"//evil.test"'])("refuses the formula %s with a sentence", async (f) => {
    const r = await renderOffice("xlsx", sheet([["x", { f }]]));
    expect(r).toMatchObject({ ok: false });
    expect(!r.ok && r.says).toMatch(/formula/);
  });

  it("refuses a bad sheet name and an oversize spec with a sentence, and never throws", async () => {
    expect(await renderOffice("xlsx", { sheets: [{ name: "a/b", columns: [{ header: "x" }], rows: [] }] })).toMatchObject({ ok: false, says: expect.stringMatching(/sheet name/) });
    const big = await renderOffice("docx", { title: "t", blocks: [{ type: "paragraph", text: "x".repeat(1_100_000) }] });
    expect(big).toMatchObject({ ok: false, says: expect.stringMatching(/too large/) });
    expect(await renderOffice("docx", { title: "t", blocks: Array.from({ length: 501 }, () => ({ type: "paragraph", text: "x" })) })).toMatchObject({ ok: false });
    expect(await renderOffice("pptx", "not json")).toMatchObject({ ok: false });
    expect(await renderOffice("pptx", null)).toMatchObject({ ok: false });
  });

  it("makes a 16:9 deck with a title slide, every layout and speaker notes", async () => {
    const r = await made("pptx", { title: "Seed round", subtitle: "2027", accent: "#6B3FA0", slides: [
      { title: "Problem", bullets: ["Slow", "Dear"], notes: "Say it plainly" },
      { title: "Market", layout: "big_number", figure: "£1.2m", bullets: ["UK bakeries"] },
      { title: "Them and us", layout: "two_column", bullets: ["Them"], right: ["Us"], table: { header: ["A", "B"], rows: [["1", "2"]] } },
      { title: "Voice", layout: "quote", quote: "Best bread in town", by: "A customer" },
    ] });
    const zip = await JSZip.loadAsync(r.bytes);
    const slide2 = await zip.file("ppt/slides/slide2.xml")!.async("string");
    expect(slide2).toContain("Problem");
    expect(await zip.file("ppt/slides/slide3.xml")!.async("string")).toContain("£1.2m");
    expect(zip.file("ppt/slides/slide5.xml")).toBeTruthy();
    expect(await zip.file("ppt/presentation.xml")!.async("string")).toContain('cx="12192000"');
  });
});

describe("officeKindFor", () => {
  it.each([
    ["Financial model for year one", "document", "xlsx"], ["Cash flow forecast", "", "xlsx"], ["P&L", "", "xlsx"], ["Launch budget", "", "xlsx"],
    ["Investor pitch deck", "business plan", "pptx"], ["Sales presentation", "", "pptx"],
    ["Business plan", "business plan", "docx"], ["Supplier contract draft", "", "docx"], ["Market report", "research report", "docx"],
    ["Brand guide", "brand identity", null], ["Logo", "logo concept", null], ["Revenue projections", "financial model", "xlsx"], ["Homepage copy", "copy", null],
  ])("%s (%s) → %s", (title, kind, want) => expect(officeKindFor(title, kind)).toBe(want));

  it("has a hint for every kind", () => expect(Object.keys(OFFICE_SPEC_HINT).sort()).toEqual(["docx", "pptx", "xlsx"]));
});
