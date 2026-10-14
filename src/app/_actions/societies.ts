"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { create, setDoor, apply, decideApplication, vote, removeMember, transferRunning, leave, inviteCompany, post } from "@/modules/societies/acts/society";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };
const door = (d: FormData) => ({ kind: str(d, "kind"), min: opt(d, "min"), fieldId: opt(d, "fieldId"), threshold: opt(d, "threshold") });

export async function createSocietyAction(_: Outcome | null, d: FormData): Promise<Outcome> { return create({ slug: str(d, "slug"), name: str(d, "name"), purpose: str(d, "purpose"), door: door(d) }); }
export async function setDoorAction(_: Outcome | null, d: FormData): Promise<Outcome> { return setDoor({ societyId: str(d, "societyId"), door: door(d) }); }
export async function applyAction(_: Outcome | null, d: FormData): Promise<Outcome> { return apply({ societyId: str(d, "societyId") }); }
export async function decideApplicationAction(_: Outcome | null, d: FormData): Promise<Outcome> { return decideApplication({ applicationId: str(d, "applicationId"), decision: str(d, "decision"), reason: opt(d, "reason") }); }
export async function voteAction(_: Outcome | null, d: FormData): Promise<Outcome> { return vote({ applicationId: str(d, "applicationId"), vote: d.get("vote") === "yes" }); }
export async function removeSocietyMemberAction(_: Outcome | null, d: FormData): Promise<Outcome> { return removeMember({ societyId: str(d, "societyId"), companyId: str(d, "companyId"), reason: opt(d, "reason") }); }
export async function transferRunningAction(_: Outcome | null, d: FormData): Promise<Outcome> { return transferRunning({ societyId: str(d, "societyId"), companyId: str(d, "companyId") }); }
export async function leaveAction(_: Outcome | null, d: FormData): Promise<Outcome> { return leave({ societyId: str(d, "societyId") }); }
export async function inviteToSocietyAction(_: Outcome | null, d: FormData): Promise<Outcome> { return inviteCompany({ societyId: str(d, "societyId"), companyId: await companyIdOf(str(d, "companyId")) }); }
export async function roomPostAction(_: Outcome | null, d: FormData): Promise<Outcome> { return post({ societyId: str(d, "societyId"), body: str(d, "body") }); }

/** A company named by its handle (as on its record) or by id: forms ask for the handle, acts take the id. */
async function companyIdOf(v: string | undefined): Promise<string | undefined> {
  if (!v) return v;
  const t = v.trim().replace(/^@/, "").toLowerCase();
  if (/^[0-9a-f-]{36}$/.test(t)) return t;
  const { companyByHandle } = await import("@/modules/companies/queries");
  return (await companyByHandle(t))?.company.id ?? t;
}
