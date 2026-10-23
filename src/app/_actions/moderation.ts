"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { reportCompany, appeal, decideAppeal } from "@/modules/moderation/acts/appeals";
import { companyIdFromHandleOrId } from "@/modules/companies/queries";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };
export async function reportCompanyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return reportCompany({ companyId: str(d, "companyId"), reason: str(d, "reason"), evidence: opt(d, "evidence") }); }
export async function appealAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return appeal({ companyId: opt(d, "companyId"), reportId: opt(d, "reportId") ?? null, about: str(d, "about"), body: str(d, "body") }); }
export async function decideAppealAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decideAppeal({ appealId: str(d, "appealId"), decision: str(d, "decision"), reason: str(d, "reason") }); }
/** Trust & Safety's "Report somebody" names the company by its handle; the act takes the id, and an unknown handle is said as such. */
export async function reportByHandleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const id = await companyIdFromHandleOrId(str(d, "handle"));
  if (!id) return { ok: false, refused: true, says: "No company answers to that handle. Copy it from their record, after the @.", code: "not-found", field: "handle" };
  const out = await reportCompany({ companyId: id, reason: str(d, "reason"), evidence: opt(d, "evidence") });
  return out.ok ? { ...out, href: "/trust" } : out;
}
