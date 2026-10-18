import { describe, it, expect } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import { CredentialPdf } from "../ui/CredentialPdf";
import { credentialLines, CREDENTIAL_FOOT } from "../credential-lines";
import type { CheckedCredential } from "../queries";

const c = {
  status: "valid", handle: "tern", name: "Tern Survey Ltd", kind: "company", issuedAt: new Date("2026-10-01"), expiresAt: null, checkedAt: new Date("2026-10-17"),
  facts: { name: "Tern Survey Ltd", score: 38, scoreSelfStated: 30, deliveries: 0, fields: ["Protocol Engineering"], licences: ["RICS 0042"], identity: { personPassedAt: new Date("2026-10-17"), entityPassedAt: null } },
} as unknown as CheckedCredential;

describe("the credential as a file", () => {
  it("prints the same lines as the page, each with its source, and the link that checks it", async () => {
    // @spec §A company record · 8, U4 (walkthrough B5: no file form; "identity" printed the entity check; a false "cannot edit" claim)
    const lines = credentialLines(c);
    expect(lines.map((l) => [l.label, l.value])).toEqual([
      ["Score", "38 out of 100"], ["Confirmed deliveries", "0"], ["Fields worked", "Protocol Engineering"], ["Confirmed licences", "RICS 0042"],
      ["Identity check", "passed on 17 Oct 2026"], ["Company check", "not passed"],
    ]);
    expect(lines[0]!.source).toContain("30 of the points rest on what the company says about itself");
    expect(lines.find((l) => l.label === "Fields worked")!.source).toBe("As the company states them.");
    expect(CREDENTIAL_FOOT).not.toMatch(/cannot edit/);
    const buf = await renderToBuffer(<CredentialPdf c={c} checkUrl="https://pantara.example/c/abcdefghijkl" />);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buf.length).toBeGreaterThan(1500);
  });

  it("a revoked credential prints its status and no facts (24 A-5)", async () => {
    const revoked = { ...c, status: "revoked", facts: {} } as unknown as CheckedCredential;
    expect(credentialLines(revoked)).toEqual([]);
    const buf = await renderToBuffer(<CredentialPdf c={revoked} checkUrl="https://pantara.example/c/abcdefghijkl" />);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
  });

  it("an individual has no company check line", () => {
    const solo = { ...c, kind: "individual", facts: { identity: { personPassedAt: null, entityPassedAt: undefined } } } as unknown as CheckedCredential;
    expect(credentialLines(solo).map((l) => [l.label, l.value])).toEqual([["Identity check", "not passed"]]);
  });
});
