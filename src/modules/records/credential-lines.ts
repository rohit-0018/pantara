// A credential's facts as lines, each saying where it comes from: the page and the file print the same words (SPEC §A company record · 8).
// The old page claimed every figure came from confirmed work and passed checks; part of the score and the fields rest on what the company
// says about itself, so each line names its source (walkthrough B5).
import { fmtDate } from "@/core/when";
import type { CheckedCredential } from "./queries";

export type CredentialLine = { label: string; value: string; source: string };

export function credentialLines(c: CheckedCredential): CredentialLine[] {
  const f = c.facts;
  const out: CredentialLine[] = [];
  if ("score" in f && f.score !== undefined) out.push({ label: "Score", value: `${f.score} out of 100`, source: f.scoreSelfStated
    ? `Worked out by Pantara. ${f.scoreSelfStated} of the points rest on what the company says about itself (that part is capped); the rest on checks other people made and confirmed work.`
    : "Worked out by Pantara from confirmed work and passed checks." });
  if ("deliveries" in f) out.push({ label: "Confirmed deliveries", value: String(f.deliveries), source: "Each one confirmed by the company that posted the job." });
  if ("fields" in f) out.push({ label: "Fields worked", value: f.fields?.join(", ") || "none stated", source: "As the company states them." });
  if ("licences" in f) out.push({ label: "Confirmed licences", value: f.licences?.join(", ") || "none confirmed", source: "Each confirmed by a person outside the company whose identity check passed." });
  if ("identity" in f && f.identity) {
    out.push({ label: "Identity check", value: f.identity.personPassedAt ? `passed on ${fmtDate(f.identity.personPassedAt)}` : "not passed", source: c.kind === "individual" ? "The person's identity, checked by hand at Pantara." : "A person on the account, checked by hand at Pantara." });
    if (f.identity.entityPassedAt !== undefined) out.push({ label: "Company check", value: f.identity.entityPassedAt ? `passed on ${fmtDate(f.identity.entityPassedAt)}` : "not passed", source: "The company itself, checked at Pantara." });
  }
  return out;
}

export const CREDENTIAL_FOOT = "Pantara works out every figure from the record; nobody types one in. Deliveries, licences and checks are confirmed by other people; the fields, and any part of the score drawn from them, rest on what the company says about itself.";
