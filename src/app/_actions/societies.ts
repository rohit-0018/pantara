"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { create, setDoor, apply, decideApplication, vote, removeMember, readmit, transferRunning, setRole, leave, inviteCompany, declineInvite, post } from "@/modules/societies/acts/society";
import { DOOR_ASKS } from "@/modules/societies/doors";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };
const door = (d: FormData) => ({ kind: str(d, "kind"), ...Object.fromEntries(DOOR_ASKS.map((a) => [a.key, opt(d, a.key)])) });

export async function createSocietyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return create({ slug: str(d, "slug"), name: str(d, "name"), purpose: str(d, "purpose"), door: door(d) }); }
export async function setDoorAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setDoor({ societyId: str(d, "societyId"), door: door(d) }); }
export async function applyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return apply({ societyId: str(d, "societyId") }); }
export async function decideApplicationAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decideApplication({ applicationId: str(d, "applicationId"), decision: str(d, "decision"), reason: opt(d, "reason") }); }
export async function voteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return vote({ applicationId: str(d, "applicationId"), vote: d.get("vote") === "yes" }); }
export async function removeSocietyMemberAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeMember({ societyId: str(d, "societyId"), companyId: str(d, "companyId"), reason: str(d, "reason") ?? "" }); }
export async function readmitSocietyMemberAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return readmit({ societyId: str(d, "societyId"), companyId: str(d, "companyId") }); }
export async function transferRunningAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return transferRunning({ societyId: str(d, "societyId"), companyId: str(d, "companyId") }); }
export async function setSocietyRoleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setRole({ societyId: str(d, "societyId"), companyId: str(d, "companyId"), admin: d.get("admin") === "yes" }); }
export async function leaveAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return leave({ societyId: str(d, "societyId") }); }
export async function inviteToSocietyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); { const companyId = await companyIdOf(str(d, "companyId")); return companyId ? inviteCompany({ societyId: str(d, "societyId"), companyId }) : NO_COMPANY; } }
export async function declineSocietyInviteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return declineInvite({ inviteId: str(d, "inviteId") }); }
export async function roomPostAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return post({ societyId: str(d, "societyId"), body: str(d, "body"), replyTo: opt(d, "replyTo") }); }

const NO_COMPANY: Outcome = { ok: false, refused: true, says: "No company answers to that handle. It is on their record page, after the @.", code: "no-company" };
async function companyIdOf(v: string | undefined): Promise<string | null> { const { companyIdFromHandleOrId } = await import("@/modules/companies/queries"); return companyIdFromHandleOrId(v); }
