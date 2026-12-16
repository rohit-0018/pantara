// A business check as its page reads it (Checklist 25): four parts, each with what was found and, for each problem, a Fix it that puts
// the ask in the Studio's box. Only the company's own checks: every read is by company in SQL.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Finding } from "./analyse";
import type { CheckFinding, GoogleCheck } from "./google-check";
import type { Listing } from "@/core/ports/places";

export type PartState = "running" | "done" | "failed" | "off";
export type CheckView = {
  id: string; site: string; host: string; free: boolean; at: Date; running: boolean;
  website: { state: PartState; score: number | null; note: string | null; findings: CheckFinding[] };
  google: { state: PartState; note: string | null; listing: Listing | null; findings: CheckFinding[] };
  ai: { state: PartState; note: string | null; asked: number; named: number; answers: { prompt: string; named: boolean }[]; findings: CheckFinding[]; runId: string | null;
    /** each question once, with what each engine that answered said */ questions: { prompt: string; by: { engine: string; named: boolean }[] }[] };
};

const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./i, ""); } catch { return u; } };

/** Pure: the website scan's findings, each problem with its Fix it ask. */
export function websiteFindings(findings: Finding[], host: string): CheckFinding[] {
  return findings.filter((f) => !f.note).map((f) => ({ key: `w.${f.key}`, part: "website" as const, ok: f.ok, says: f.says, fix: f.ok ? null : f.fix,
    ask: f.ok ? null : `Fix this on our website ${host}: ${f.says}${f.fix ? ` ${f.fix}` : ""}`.slice(0, 1400) }));
}

/** Pure: the run's answers by question, one result per engine (named in any of its repeats), and the engines that answered none. */
export function byQuestion(rows: { text: string; engine: string; status: string; named: boolean }[]) {
  const questions = new Map<string, Map<string, boolean>>();
  for (const r of rows.filter((x) => x.status === "completed")) {
    const q = questions.get(r.text) ?? new Map<string, boolean>(); questions.set(r.text, q);
    q.set(r.engine, (q.get(r.engine) ?? false) || r.named);
  }
  const answered = new Set(rows.filter((r) => r.status === "completed").map((r) => r.engine));
  return {
    questions: [...questions].map(([prompt, by]) => ({ prompt, by: [...by].map(([engine, named]) => ({ engine, named })) })),
    failed: [...new Set(rows.map((r) => r.engine))].filter((e) => !answered.has(e)),
  };
}

/** Pure: what the AI answers part says: one problem when the business was named in none of the answers, or in few of them. */
export function aiFindings(answers: { prompt: string; named: boolean }[], name: string, host: string): CheckFinding[] {
  if (!answers.length) return [];
  const named = answers.filter((a) => a.named).length;
  const missed = [...new Set(answers.filter((a) => !a.named).map((a) => `"${a.prompt}"`))];
  return [{ key: "ai.named", part: "ai", ok: named === answers.length, says: named === answers.length ? `AI assistants named ${name} in all ${answers.length} answers.` : named ? `AI assistants named ${name} in ${named} of ${answers.length} answers.` : `AI assistants did not name ${name} in any of ${answers.length} answers.`,
    fix: named === answers.length ? null : "Say plainly on the website and the listings what the business does, where, and for whom, so AI assistants can repeat it.",
    ask: named === answers.length ? null : `Help ${name} get named when people ask AI assistants ${missed.slice(0, 3).join(", ")}: what to change on ${host} and our listings.` }];
}

export async function businessCheckOf(id: string, companyId: string): Promise<CheckView | null> {
  const c = await db().selectFrom("business_checks as b").innerJoin("companies as co", "co.id", "b.company_id")
    .select(["b.id", "b.site", "b.free", "b.created_at", "b.scan_id", "b.ai_run_id", "b.ai_note", "b.google_state", "b.google", "co.name"])
    .where("b.id", "=", id).where("b.company_id", "=", companyId).executeTakeFirst();
  if (!c) return null;
  const host = hostOf(c.site);
  const scan = c.scan_id ? await db().selectFrom("visibility_scans").select(["state", "findings", "error"]).where("id", "=", c.scan_id).where("company_id", "=", companyId).executeTakeFirst() : null;
  const sf = (scan?.findings ?? null) as { findings?: Finding[]; score?: number } | null;
  const website: CheckView["website"] = !scan ? { state: "failed", score: null, note: "The website was not checked.", findings: [] }
    : scan.state === "done" ? { state: "done", score: typeof sf?.score === "number" ? sf.score : null, note: null, findings: websiteFindings(sf?.findings ?? [], host) }
    : scan.state === "failed" ? { state: "failed", score: null, note: scan.error ?? "The website could not be read.", findings: [] }
    : { state: "running", score: null, note: null, findings: [] };

  const g = (c.google ?? null) as GoogleCheck | null;
  const google: CheckView["google"] = c.google_state === "queued" ? { state: "running", note: null, listing: null, findings: [] }
    : c.google_state === "no-key" ? { state: "off", note: "Google is not connected here yet, so the listing and reviews were not read.", listing: null, findings: [] }
    : c.google_state === "failed" || !g ? { state: "failed", note: "Google could not be read just now.", listing: null, findings: [] }
    : { state: "done", note: null, listing: g.listing, findings: g.findings };

  let ai: CheckView["ai"] = { state: "off", note: c.ai_note ?? "AI answers were not asked.", asked: 0, named: 0, answers: [], findings: [], runId: null, questions: [] };
  if (c.ai_run_id) {
    const run = await db().selectFrom("ai_vis_runs").select(["state", "project_id"]).where("id", "=", c.ai_run_id).where("company_id", "=", companyId).executeTakeFirst();
    const rows = await db().selectFrom("ai_vis_observations as o").innerJoin("ai_vis_prompt_versions as v", "v.id", "o.prompt_version_id")
      .select(["o.status", "o.model", "v.text", sql<boolean>`exists (select 1 from ai_vis_mentions m join ai_vis_brands b on b.id = m.brand_id where m.observation_id = o.id and b.is_target)`.as("named")])
      .where("o.run_id", "=", c.ai_run_id).where("o.company_id", "=", companyId).orderBy("v.id").orderBy("o.model").orderBy("o.id").execute();
    const answers = rows.filter((r) => r.status === "completed").map((r) => ({ prompt: r.text, named: !!r.named }));
    const going = rows.some((r) => r.status === "queued" || r.status === "running");
    const grouped = byQuestion(rows.map((r) => ({ text: r.text, engine: r.model.split("/").pop() ?? r.model, status: r.status, named: !!r.named })));
    // one engine answering none is said, not only all of them (QA 15 Dec L4)
    const partial = !going && answers.length && grouped.failed.length ? `No answer from ${grouped.failed.join(" or ")} this time.` : null;
    ai = { state: going ? "running" : answers.length ? "done" : "failed", note: !going && !answers.length ? "The AI assistants did not answer this time." : partial, asked: rows.length,
      named: answers.filter((a) => a.named).length, answers, findings: going ? [] : aiFindings(answers, c.name, host), runId: run ? c.ai_run_id : null, questions: grouped.questions };
  }
  return { id: c.id, site: c.site, host, free: c.free, at: c.created_at, running: [website.state, google.state, ai.state].includes("running"), website, google, ai };
}

/** The company's checks, newest first; and whether it has had one (its free check is used). */
export async function businessChecksOf(companyId: string, limit = 10) {
  return db().selectFrom("business_checks").select(["id", "site", "free", "created_at"]).where("company_id", "=", companyId).orderBy("created_at", "desc").limit(limit).execute();
}
export async function hadBusinessCheck(companyId: string): Promise<boolean> {
  return !!(await db().selectFrom("business_checks").select("id").where("company_id", "=", companyId).executeTakeFirst());
}
/** The website the company gave on its profile, to start a check from. */
export async function companySite(companyId: string): Promise<string | null> {
  return (await db().selectFrom("companies").select("website").where("id", "=", companyId).executeTakeFirst())?.website ?? null;
}
