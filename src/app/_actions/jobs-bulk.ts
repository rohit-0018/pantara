"use server";
import "@/registry/jobs";
// Posting many jobs from a spreadsheet (House; design/37 #21): each good row through jobs.post, one by one, so each meets every check, cap
// and fee a job posted by hand meets; the outcome of each row comes back, and a refused row never stops the others.
import type { Outcome } from "@/core/act";
import { viewer } from "@/core/session";
import { CURRENCIES } from "@/core/money";
import { post } from "@/modules/jobs/acts/post";
import { parseBulk } from "@/modules/jobs/bulk";
import { bulkPostAllowed } from "@/modules/jobs/queries";
import { allFields } from "@/modules/companies/queries";

export type BulkResult = { line: number; title: string; ok: boolean; says: string; href?: string };

export async function postManyAction(text: string): Promise<{ ok: true; results: BulkResult[] } | { ok: false; says: string }> {
  const actor = await viewer();
  if (!actor?.companyId) return { ok: false, says: "Sign in and pick a company to post as." };
  if (!(await bulkPostAllowed(actor.companyId))) return { ok: false, says: "Posting many jobs from a spreadsheet is part of House. See the plans." };
  const parsed = parseBulk(String(text).slice(0, 2_000_000), (await allFields()).map((f) => ({ id: f.id, name: f.name })), CURRENCIES, actor.settings.currency ?? "GBP");
  if (parsed.error) return { ok: false, says: parsed.error };
  const results: BulkResult[] = [];
  for (const r of parsed.rows) {
    if (!r.input) { results.push({ line: r.line, title: r.title, ok: false, says: r.error! }); continue; }
    const o: Outcome = await post({ ...r.input, currency: r.input.currency as (typeof CURRENCIES)[number], deadline: r.input.deadline ? new Date(`${r.input.deadline}T23:59:00Z`) : null } as never);
    results.push({ line: r.line, title: r.title, ok: o.ok, says: o.says, ...(o.ok && o.href ? { href: o.href } : {}) });
  }
  return { ok: true, results };
}
