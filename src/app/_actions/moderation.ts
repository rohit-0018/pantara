"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { reportCompany, appeal, decideAppeal } from "@/modules/moderation/acts/appeals";
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };
export async function reportCompanyAction(_: Outcome | null, d: FormData): Promise<Outcome> { return reportCompany({ companyId: str(d, "companyId"), reason: str(d, "reason"), evidence: opt(d, "evidence") }); }
export async function appealAction(_: Outcome | null, d: FormData): Promise<Outcome> { return appeal({ companyId: opt(d, "companyId"), reportId: opt(d, "reportId") ?? null, about: str(d, "about"), body: str(d, "body") }); }
export async function decideAppealAction(_: Outcome | null, d: FormData): Promise<Outcome> { return decideAppeal({ appealId: str(d, "appealId"), decision: str(d, "decision"), reason: str(d, "reason") }); }
