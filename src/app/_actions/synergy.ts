"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { addSomeone, removeAdded } from "@/modules/synergy/acts/add";
import { markLink, reveal, introduce } from "@/modules/synergy/acts/links";
import { setFactor, setSupply, setComplement, setNeed } from "@/modules/synergy/acts/ops";
import { setRoute } from "@/modules/studio/acts/plan";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k)?.trim(); return v ? v : undefined; };

/** Add someone (Checklist 93.1): a tap on a profile or a QR code (companyId), an @handle, or a name with an email or a link. */
export async function addSomeoneAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  return addSomeone({ companyId: opt(d, "companyId"), handle: opt(d, "handle"), personId: opt(d, "personId"), name: opt(d, "name"), email: opt(d, "email"), link: opt(d, "link"), metAt: opt(d, "metAt") });
}
export async function removeAddedAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeAdded({ id: str(d, "id") }); }
export async function markLinkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return markLink({ linkId: str(d, "linkId"), verdict: str(d, "verdict") }); }
export async function revealLinkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return reveal({ linkId: str(d, "linkId") }); }
export async function introduceAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return introduce({ linkId: str(d, "linkId"), note: opt(d, "note") }); }
/** Add to a plan (Checklist 94): a plan's unposted row is offered to this company first when it is posted, within the owner's limits. */
export async function addToPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  const [planId, seq] = (str(d, "row") ?? "").split(":");
  return setRoute({ planId, seq: Number(seq), pick: "chosen", companyId: str(d, "companyId") });
}
export async function setFactorAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setFactor({ key: str(d, "key"), weight: str(d, "weight") }); }
export async function setSupplyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setSupply({ seller: str(d, "seller"), buyer: str(d, "buyer"), weight: str(d, "weight"), why: str(d, "why") ?? "" }); }
export async function setComplementAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setComplement({ a: str(d, "a"), b: str(d, "b"), weight: str(d, "weight"), why: str(d, "why") ?? "" }); }
export async function setNeedAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setNeed({ industry: str(d, "industry"), fieldId: str(d, "fieldId"), weight: str(d, "weight") }); }
