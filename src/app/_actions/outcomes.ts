"use server";
// Outcomes and sharing (Checklist Part 5 items 60, 72-75): the owner's yes to the accounts in the library, shared results, a project others
// may copy and starting from one, and the keys for other AI tools. Each form calls one act.
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { setAccountsConsent } from "@/modules/outcomes/acts/consent";
import { share, stopSharing } from "@/modules/outcomes/acts/share";
import { allowCopy, copyPlan } from "@/modules/projects/acts/copy";
import { createKey, revokeKey } from "@/modules/api/acts/keys";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string).trim() : "");
const on = (d: FormData, k: string) => d.get(k) === "on" || d.get(k) === "true" || d.get(k) === "yes";

export async function accountsConsentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setAccountsConsent({ accounts: on(d, "accounts") }); }
export async function shareAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  const input = { kind: str(d, "kind"), subject: str(d, "subject") };
  return str(d, "stop") === "yes" ? stopSharing(input) : share(input);
}
export async function allowCopyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return allowCopy({ projectId: str(d, "projectId"), allowed: on(d, "allowed") }); }
export async function copyPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return copyPlan({ code: str(d, "code"), invite: on(d, "invite") }); }
export async function createKeyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return createKey({ name: str(d, "name"), mayPost: on(d, "mayPost") }); }
export async function revokeKeyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return revokeKey({ keyId: str(d, "keyId") }); }
