// The invoice as a file (SPEC §Money, SCOPE p4 "Invoices"): the same rows the page shows, laid out for paper.
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { fmt } from "@/core/money";
import { fmtLong, type Fmt } from "@/core/when";
import type { invoiceByNumber } from "../queries";

export type InvoiceRow = NonNullable<Awaited<ReturnType<typeof invoiceByNumber>>>;
const s = StyleSheet.create({
  page: { padding: 48, fontSize: 11, fontFamily: "Helvetica", color: "#1b1420" },
  meta: { fontSize: 10, color: "#6f6676" }, // sentence case, no spaced capitals (2026-11-25)
  h1: { fontSize: 22, fontFamily: "Helvetica-Bold", marginTop: 4 },
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  party: { width: "48%" },
  bold: { fontFamily: "Helvetica-Bold" },
  table: { marginTop: 24, borderTopWidth: 1, borderColor: "#e8e2e6" },
  line: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderColor: "#e8e2e6" },
  foot: { marginTop: 28, fontSize: 9, color: "#6f6676", lineHeight: 1.5 },
});
export function InvoicePdf({ inv, tz }: { inv: InvoiceRow; /** the reader's zone and format, as the page reads them (26 C-15) */ tz?: Fmt }) {
  const day = (d: Date | null) => (d ? fmtLong(d, tz) : "not yet"); // never a dash (the copy rule)
  return (
    <Document title={inv.number} author="Pantara">
      <Page size="A4" style={s.page}>
        <Text style={s.meta}>{inv.kind === "fee" ? "Platform fee invoice" : inv.kind === "raise" ? "Raise fee invoice" : "Invoice"}</Text>
        <Text style={s.h1}>{inv.number}</Text>
        <View style={s.row}><Text>Issued {day(inv.issued_at)}</Text><Text>Paid {day(inv.paid_at)}</Text><Text style={s.bold}>{inv.state.toUpperCase()}</Text></View>
        <View style={[s.row, { marginTop: 24 }]}>
          <View style={s.party}><Text style={s.meta}>From</Text><Text style={s.bold}>{inv.from_name ?? "Pantara"}</Text>{inv.from_location ? <Text>{inv.from_location}</Text> : null}{inv.from_vat ? <Text>VAT {inv.from_vat}</Text> : null}</View>
          <View style={s.party}><Text style={s.meta}>To</Text><Text style={s.bold}>{inv.to_name}</Text>{inv.to_location ? <Text>{inv.to_location}</Text> : null}{inv.to_vat ? <Text>VAT {inv.to_vat}</Text> : null}</View>
        </View>
        <View style={s.table}>
          <View style={s.line}><Text>{inv.kind === "raise" ? `Flat raise fee for ${inv.code} · ${inv.title}` : inv.kind === "fee" ? `Platform fee on ${inv.code} · ${inv.title}` : `${inv.code} · ${inv.title}${inv.confirmed_at ? ` · confirmed ${day(inv.confirmed_at)}` : ""}`}</Text><Text>{fmt(inv.amount, inv.currency)}</Text></View>
          {inv.vat_minor > 0n ? <View style={s.line}><Text>VAT</Text><Text>{fmt(inv.vat_minor, inv.currency)}</Text></View> : null}
          <View style={s.line}><Text style={s.bold}>Total</Text><Text style={s.bold}>{fmt(inv.amount + inv.vat_minor, inv.currency)}</Text></View>
        </View>
        <Text style={s.foot}>Settled against held funds. Pantara is not a party to the work.</Text>
      </Page>
    </Document>
  );
}
