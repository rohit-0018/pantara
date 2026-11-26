// The credential as a file (SPEC §A company record · 8: "as a link or a file"): the same lines as the page, with the link that checks it.
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { fmtDateTime } from "@/core/when";
import type { CheckedCredential } from "../queries";
import { credentialLines, CREDENTIAL_FOOT } from "../credential-lines";

const s = StyleSheet.create({
  page: { padding: 48, fontSize: 11, fontFamily: "Helvetica", color: "#1b1420" },
  meta: { fontSize: 10, color: "#6f6676" }, // sentence case, no spaced capitals (2026-11-25)
  h1: { fontSize: 22, fontFamily: "Helvetica-Bold", marginTop: 4 },
  line: { paddingVertical: 8, borderBottomWidth: 1, borderColor: "#e8e2e6" },
  bold: { fontFamily: "Helvetica-Bold" },
  small: { fontSize: 9, color: "#6f6676", marginTop: 2 },
  check: { marginTop: 24, padding: 12, backgroundColor: "#f4f0f2" },
  foot: { marginTop: 20, fontSize: 9, color: "#6f6676", lineHeight: 1.5 },
});

export function CredentialPdf({ c, checkUrl }: { c: CheckedCredential; checkUrl: string }) {
  return (
    <Document title={`${c.name} · Pantara credential`} author="Pantara">
      <Page size="A4" style={s.page}>
        <Text style={s.meta}>Pantara credential · {c.status === "valid" ? "valid" : c.status.replace("-", " ")}</Text>
        <Text style={s.h1}>{c.name}</Text>
        <Text style={s.small}>Issued {fmtDateTime(c.issuedAt)}{c.expiresAt ? ` · valid until ${fmtDateTime(c.expiresAt)}` : ""} · this copy made {fmtDateTime(c.checkedAt)} (UK time)</Text>
        {c.status !== "valid" ? <Text style={[s.bold, { marginTop: 12 }]}>This credential is {c.status.replace("-", " ")}, so its facts are no longer shown here.</Text> : null}
        <View style={{ marginTop: 16, borderTopWidth: 1, borderColor: "#e8e2e6" }}>
          {credentialLines(c).map((l) => (
            <View key={l.label} style={s.line}><Text><Text style={s.bold}>{l.label}: </Text>{l.value}</Text><Text style={s.small}>{l.source}</Text></View>
          ))}
        </View>
        <View style={s.check}>
          <Text style={s.bold}>Check this file</Text>
          <Text style={{ marginTop: 4 }}>Open {checkUrl} . No account is needed. That page reads the live record and says if the credential was revoked or has expired; where it differs from this copy, the page is right.</Text>
        </View>
        <Text style={s.foot}>{CREDENTIAL_FOOT}</Text>
      </Page>
    </Document>
  );
}
