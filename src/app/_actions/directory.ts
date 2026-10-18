"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { shortlist, unshortlist } from "@/modules/directory/acts/shortlist";
import { invite } from "@/modules/jobs/acts/accept";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

export async function shortlistAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return shortlist({ companyId: str(d, "companyId"), note: opt(d, "note") }); }
export async function unshortlistAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unshortlist({ companyId: str(d, "companyId") }); }
/** Invite a shortlisted company straight to a job: the ordinary jobs.invite act (SPEC §Finding a company · 9). */
export async function inviteFromShortlistAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return invite({ jobId: str(d, "jobId"), companyId: str(d, "companyId") }); }
