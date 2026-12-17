"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { confirm, ignore, withdraw, confirmClaim, recommend, ask, answerAsk, takeCorrection, withdrawAsk } from "@/modules/vouches/acts/vouch";
import { addClaim, removeClaim, proveClaim, checkClaim, reportClaim } from "@/modules/vouches/acts/claims";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function confirmVouchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return confirm({ vouchId: str(d, "vouchId") }); }
export async function ignoreVouchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return ignore({ vouchId: str(d, "vouchId") }); }
export async function withdrawVouchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return withdraw({ vouchId: str(d, "vouchId") }); }

export async function addClaimAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  return addClaim({ on: str(d, "on"), card: str(d, "card"), kind: str(d, "kind"), line: str(d, "line"), orgName: str(d, "orgName"), orgDomain: str(d, "orgDomain"), fromYear: str(d, "fromYear"), toYear: str(d, "toYear"), importedFrom: str(d, "importedFrom") || undefined });
}
export async function removeClaimAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeClaim({ claimId: str(d, "claimId") }); }
export async function proveClaimAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return proveClaim({ claimId: str(d, "claimId"), jobId: str(d, "jobId") }); }
export async function checkClaimAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return checkClaim({ claimId: str(d, "claimId"), found: str(d, "found") === "1", by: str(d, "by"), ref: str(d, "ref") }); }
export async function reportClaimAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return reportClaim({ claimId: str(d, "claimId"), reason: str(d, "reason") }); }

export async function confirmClaimAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return confirmClaim({ claimId: str(d, "claimId"), howKnown: str(d, "howKnown") }); }
export async function recommendAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return recommend({ toCompanyId: str(d, "toCompanyId"), toPersonId: str(d, "toPersonId"), fieldId: str(d, "fieldId"), body: str(d, "body") }); }
export async function askVouchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return ask({ claimId: str(d, "claimId"), toPersonId: str(d, "toPersonId"), note: str(d, "note") }); }
export async function answerAskAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return answerAsk({ askId: str(d, "askId"), answer: str(d, "answer"), howKnown: str(d, "howKnown"), correction: str(d, "correction") }); }
export async function takeCorrectionAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return takeCorrection({ askId: str(d, "askId") }); }
export async function withdrawAskAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return withdrawAsk({ askId: str(d, "askId") }); }
