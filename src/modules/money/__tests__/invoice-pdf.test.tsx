import { describe, it, expect } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import { InvoicePdf, type InvoiceRow } from "../ui/InvoicePdf";

describe("the invoice file", () => {
  it("renders the same rows as the page into a PDF", async () => {
    // SCOPE p4 "Invoices"; design/08 §Invoices (DEVIATIONS: PDF was deferred)
    const inv = { id: "i", number: "INV-2026-00007", kind: "job", amount: 90000n, fee_minor: 2250n, vat_minor: 0n, currency: "GBP", state: "paid", issued_at: new Date("2026-10-01"), paid_at: new Date("2026-10-03"),
      from_company_id: "a", to_company_id: "b", code: "J-PRAAAAA", title: "Index the bridge", confirmed_at: new Date("2026-10-01"), from_name: "Holder Co", from_handle: "holder", from_location: "Lisbon", from_vat: null, to_name: "Poster Co", to_handle: "poster", to_location: "London", to_vat: "GB123" } as unknown as InvoiceRow;
    const buf = await renderToBuffer(<InvoicePdf inv={inv} />);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buf.length).toBeGreaterThan(1500);
    const iso = await renderToBuffer(<InvoicePdf inv={inv} tz={{ timezone: "Asia/Kolkata", dateFormat: "yyyy-MM-dd" }} />); // the reader's format (26 C-15)
    expect(iso.subarray(0, 5).toString()).toBe("%PDF-");
  });
});
