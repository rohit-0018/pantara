// A project's business checks (client chat 2026-12-01 and 2026-12-04: "the checks of business like website, cybersecurity product etc"):
// each derived from what is already stored, never kept on its own. The project's own company only: the checks read its bank and its pieces.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";

export type CheckState = "met" | "doing" | "open";
export type CheckKey = "website" | "brand" | "bank" | "identity" | "security" | "legal";
export type BusinessCheck = {
  key: CheckKey; name: string; state: CheckState; says: string; href: string | null; /** only on the map as a brick, not started: open, said as planned */ planned?: boolean;
  /** what Pantara AI is asked, and the brick posted for people, when the check is open */ ask: string | null; brick: { title: string; fieldId: string } | null;
};

type Kind = { key: CheckKey; name: string; words?: RegExp; field?: string; ask?: string; brick?: { title: string; fieldId: string } };
// a field counts only where the field is the check (Security & Audit, Legal); a website or a logo is told by its words (design/35 business checks)
export const CHECKS: Kind[] = [
  { key: "website", name: "Website", words: /\b(web ?sites?|landing pages?|home ?page|web pages?)\b/i, ask: "Make a website for this business", brick: { title: "Build the business website", fieldId: "FE" } },
  { key: "brand", name: "Logo and brand", words: /\b(logos?|brand(ing)?|visual identity)\b/i, ask: "Draw a logo and brand look for this business", brick: { title: "Logo and brand identity", fieldId: "DS" } },
  { key: "bank", name: "Business bank account", words: /\bbank(ing)? accounts?\b/i }, // a bank-account job on the map reads Planned, as the others do (QA 2026-12-10 #11)
  { key: "identity", name: "Identity check" },
  { key: "security", name: "Cybersecurity", field: "SC", words: /\b(cyber\w*|security|pen(etration)? ?test\w*)\b/i, ask: "Write a cybersecurity checklist for this business", brick: { title: "Cybersecurity review", fieldId: "SC" } },
  { key: "legal", name: "Legal (terms and privacy)", field: "LE", words: /\b(terms( of (service|use))?|privacy|legal)\b/i, ask: "Draft the terms of service and privacy policy for this business", brick: { title: "Check and sign the legal documents", fieldId: "LE" } },
];

const MET_JOB = new Set(["delivered", "confirmed", "paid"]);
const DOING_JOB = new Set(["open", "accepted", "disputed"]);
type Row = { seq: number; title?: string; fieldId?: string; postedJobId?: string | null; by?: string };

/** The six checks for this project, or null when the reader is not the project's own company. */
export async function businessChecksOf(projectId: string, actor: Actor | null): Promise<BusinessCheck[] | null> {
  if (!actor?.companyId) return null;
  const c = actor.companyId;
  const p = await db().selectFrom("projects as p").innerJoin("companies as co", "co.id", "p.company_id").select(["p.id", "p.code", "co.kind"])
    .where("p.id", "=", projectId).where("p.company_id", "=", c).executeTakeFirst();
  if (!p) return null;
  // the project's plans as its page reads them (agent/queries projectPlanIds): its own, and those cut in its conversations
  const plans = await db().selectFrom("studio_plans as s").select(["s.id", "s.rows"]).where("s.company_id", "=", c)
    .where((eb) => eb.or([eb("s.project_id", "=", p.id), eb.exists(eb.selectFrom("assistant_threads as t").select("t.id").where("t.company_id", "=", c).where("t.project_id", "=", p.id).where(sql<boolean>`s.id = any(t.plan_ids)`))]))
    .execute();
  const planIds = plans.map((x) => x.id);
  const [works, jobs, ids, bank] = await Promise.all([
    planIds.length ? db().selectFrom("studio_ai_works").select(["id", "kind", "title", "state", sql<boolean>`svg is not null and meta is not null`.as("logo")])
      .where("company_id", "=", c).where("plan_id", "in", planIds).where("state", "in", ["running", "done", "failed"]).orderBy("created_at", "desc").execute() : [],
    db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").select(["j.code", "j.title", "j.field_id", "j.state"]).where("pj.project_id", "=", p.id).execute(),
    // a sole trader is checked as a person, a company as an entity (verification/ui VerificationRoom)
    db().selectFrom("identity_checks").select(["state", "expires_at"])
      .where((eb) => p.kind === "individual"
        ? eb.and([eb("kind", "=", "person"), eb("person_id", "in", eb.selectFrom("memberships").select("person_id").where("company_id", "=", c).where("removed_at", "is", null))])
        : eb.and([eb("kind", "=", "entity"), eb("company_id", "=", c)]))
      .orderBy("created_at", "desc").execute(),
    db().selectFrom("payout_destinations").select(["masked", "verified_at"]).where("company_id", "=", c).where("rail", "<>", "usdc").where("removed_at", "is", null).orderBy("verified_at", sql`desc nulls last`).execute(),
  ]);
  const rows = plans.flatMap((x) => (Array.isArray(x.rows) ? (x.rows as Row[]) : []).filter((r) => !r.postedJobId));
  const piece = (id: string) => `/projects/${p.code}?open=${id}`;

  return CHECKS.map((k): BusinessCheck => {
    const base = { key: k.key, name: k.name, ask: null, brick: null };
    if (k.key === "bank") {
      const b = bank[0], onMap = rows.find((r) => k.words!.test(r.title ?? ""));
      if (!b && onMap) return { ...base, state: "open", planned: true, says: `Planned: "${onMap.title}" is on the map, not started`, href: "/money#payouts" };
      return b?.verified_at ? { ...base, state: "met", says: `Account ${b.masked} on Money`, href: "/money#payouts" }
        : b ? { ...base, state: "doing", says: `Account ${b.masked} added, not verified yet`, href: "/money#payouts" }
        : { ...base, state: "open", says: "No bank account on Money yet", href: "/money#payouts" };
    }
    if (k.key === "identity") {
      const now = Date.now();
      const passed = ids.some((i) => i.state === "passed" && (!i.expires_at || new Date(i.expires_at).getTime() > now));
      return passed ? { ...base, state: "met", says: p.kind === "individual" ? "Identity checked" : "Company checked", href: "/settings#verification" }
        : ids.some((i) => i.state === "started") ? { ...base, state: "doing", says: "Under review", href: "/settings#verification" }
        : { ...base, state: "open", says: ids[0]?.state === "failed" ? "The last check did not pass; start it again" : ids[0]?.state === "passed" ? "The check has expired; start it again" : "Not checked yet", href: "/settings#verification" };
    }
    const fits = (title: string, field?: string | null) => (!!k.field && field === k.field) || !!k.words?.test(title);
    const workFits = (w: (typeof works)[number]) => (k.key === "website" && w.kind === "site") || (k.key === "brand" && w.logo) || (k.key !== "website" && w.kind !== "site" && fits(w.title));
    const made = works.find((w) => w.state === "done" && workFits(w));
    // a security or legal draft is not a review: Done takes a delivered job (review 2026-12-05)
    if (made && (k.key === "website" || k.key === "brand")) return { ...base, state: "met", says: `Pantara AI made "${made.title}"`, href: piece(made.id) };
    const done = jobs.find((j) => MET_JOB.has(j.state) && fits(j.title, j.field_id));
    if (done) return { ...base, state: "met", says: `${done.title} · ${done.state}`, href: `/jobs/${done.code}` };
    const making = works.find((w) => w.state === "running" && workFits(w));
    if (making) return { ...base, state: "doing", says: `Pantara AI is making "${making.title}"`, href: null };
    const held = jobs.find((j) => DOING_JOB.has(j.state) && fits(j.title, j.field_id));
    if (made) return { ...base, state: "doing", says: `Pantara AI drafted "${made.title}"; a review by people makes it done`, href: piece(made.id) };
    if (held) return { ...base, state: "doing", says: `${held.title} · ${held.state === "open" ? "posted" : held.state}`, href: `/jobs/${held.code}` };
    // a piece that failed says so, never "not started" (Kirill, Telegram 2026-12-07)
    const failed = works.find((w) => workFits(w));
    if (failed?.state === "failed") return { ...base, state: "open", says: `Pantara AI could not finish "${failed.title}"; run it again`, href: piece(failed.id) };
    const planned = rows.find((r) => fits(r.title ?? "", r.fieldId));
    if (planned) return { ...base, state: "open", planned: true, says: `Planned: "${planned.title}" is on the map, not started`, href: null };
    return { ...base, state: "open", says: "Nothing in this project yet", href: null, ask: k.ask ?? null, brick: k.brick ?? null };
  });
}
