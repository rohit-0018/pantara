// The Invoices tab as a book (the owner 2026-12-07: "use your creativity"): the invoices by month with the one picked drawn as its paper
// beside them. Drawn from plain rows, the way the page hands them over; no database.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/money", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { Ledger } from "../ui/money/Ledger";
import type { MoneyBoard } from "../money-queries";

const ME = "00000000-0000-7000-8000-00000000000a", THEM = "00000000-0000-7000-8000-00000000000b";
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const row = (o: Record<string, unknown>) => ({ fee_minor: null, currency: "GBP", state: "paid", issued_at: new Date("2026-10-28T10:00:00Z"), paid_at: new Date("2026-10-29T10:00:00Z"), code: "J-PRAAAAB", from_face: null, to_face: null, ...o });
const invoices = [
  row({ id: "i3", number: "INV-2026-00003", kind: "work", amount: 250000n, title: "Sequencer status page", from_name: "Dev Co", to_name: "Northwind Labs", from_company_id: ME, to_company_id: THEM, issued_at: new Date("2026-11-03T10:00:00Z"), paid_at: null, state: "issued" }),
  row({ id: "i2", number: "INV-F-2026-00002", kind: "fee", amount: 6250n, title: "Sequencer status page", from_name: null, to_name: "Dev Co", from_company_id: null, to_company_id: ME }),
  row({ id: "i1", number: "INV-2026-00001", kind: "work", amount: 360000n, title: "Indexer for the collection pages", from_name: "Northwind Labs", to_name: "Dev Co", from_company_id: THEM, to_company_id: ME }),
] as unknown as MoneyBoard["invoices"];

describe("the invoice book", () => {
  it("files the invoices by month, counts sent and received, and draws the newest as its paper with both ways out", () => {
    const html = renderToStaticMarkup(<Ledger invoices={invoices} companyId={ME} tz="UTC" />);
    const said = text(html);
    expect(html).toMatch(/<h2 id="invoices-h"[^>]*>Invoices <span[^>]*>3<\/span><\/h2>/);
    expect(said).toMatch(/All 3 Sent 1 Received 2/);
    expect(said.indexOf("November 2026")).toBeGreaterThan(-1);
    expect(said.indexOf("November 2026")).toBeLessThan(said.indexOf("October 2026")); // newest month first
    // a row says what it is for, its number, who is on the other side and when
    expect(said).toContain("Sequencer status page INV-2026-00003 · to Northwind Labs · 03 Nov 2026");
    expect(said).toContain("Platform fee INV-F-2026-00002 · from Pantara · 28 Oct 2026");
    expect(html).toContain('aria-label="PDF of INV-2026-00001"');
    // the paper: the first invoice until another is picked, stamped with its state, with its PDF and its own page
    const paper = html.slice(html.indexOf("m-paper"));
    expect(paper).toContain('data-state="issued"');
    expect(text(paper)).toContain("INV-2026-00003");
    expect(text(paper)).toContain("£2,500");
    expect(text(paper)).toMatch(/Paid Not yet/); // issued, not paid: never a dash
    expect(paper).toContain('href="/money/invoices/INV-2026-00003/pdf"');
    expect(paper).toContain('href="/money/invoices/INV-2026-00003"');
    expect(html).not.toContain("font-mono");
    expect(said).not.toContain("J-PRAAAAB"); // the job's code is not copy
    expect(said).not.toMatch(/[—–]|--/);
  });

  it("with no invoices says so, with the way to the work", () => {
    const html = renderToStaticMarkup(<Ledger invoices={[] as unknown as MoneyBoard["invoices"]} companyId={ME} tz="UTC" />);
    expect(text(html)).toContain("No invoices yet");
    expect(html).toContain('href="/work"');
  });
});
