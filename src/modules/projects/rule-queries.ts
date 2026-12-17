// A project's Rules, as the owner reads them (Checklist items 7, 8, 10): each Rule in a sentence, what the last check found, and the work
// it suggests or started; the last changes, so the owner can undo them; and the work waiting on the owner, for the to-do list. The
// project's own company only, in the WHERE of every read.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { ruleWords, valueWords, type RuleAction, type RuleWatch } from "./rules";
import type { PotChange } from "./pot-queries";
import { creditsLineOf, type CreditsLineData } from "@/core/switch-credits";

export type RuleView = {
  id: string; watch: RuleWatch; host: string; line: number; action: RuleAction; active: boolean; says: string;
  state: "unknown" | "kept" | "crossed"; found: string | null; checkedAt: Date | null; waiting: boolean; heldWhy: string | null; job: string | null;
  work: { title: string | null; brief: string | null; fieldId: string | null; criteria: string[]; priceMinor: bigint | null; currency: string; days: number | null };
};

export async function rulesOf(projectId: string, actor: Actor | null): Promise<{ rules: RuleView[]; changes: PotChange[]; credits: CreditsLineData } | null> {
  const co = actor?.companyId;
  if (!co) return null;
  const own = await db().selectFrom("projects").select("id").where("id", "=", projectId).where("company_id", "=", co).executeTakeFirst();
  if (!own) return null;
  const rows = await db().selectFrom("project_rules as r").leftJoin("jobs as j", "j.id", "r.job_id").selectAll("r").select("j.code as job_code")
    .where("r.project_id", "=", projectId).where("r.company_id", "=", co).orderBy("r.created_at").execute();
  const rules = rows.map((r): RuleView => ({
    id: r.id, watch: r.watch as RuleWatch, host: r.host, line: r.line, action: r.action as RuleAction, active: r.active, says: ruleWords(r),
    state: r.state as RuleView["state"], found: r.checked_at && r.state !== "unknown" ? valueWords(r.watch, r.last_value) : null, checkedAt: r.checked_at, waiting: r.waiting, heldWhy: r.held_why, job: r.job_code,
    work: { title: r.work_title, brief: r.work_brief, fieldId: r.work_field_id, criteria: Array.isArray(r.work_criteria) ? (r.work_criteria as string[]) : [], priceMinor: r.work_price_minor === null ? null : BigInt(r.work_price_minor), currency: r.currency, days: r.work_days },
  }));
  const [changes, credits] = await Promise.all([ruleChanges(projectId), creditsLineOf(co, "rule")]);
  return { rules, changes, credits };
}

const CHANGE_NAMES = ["rule.set", "rule.removed", "rule.undone"];
async function ruleChanges(projectId: string): Promise<PotChange[]> {
  const rows = await db().selectFrom("events as e").leftJoin("persons as p", "p.id", "e.actor_person_id").leftJoin("companies as c", "c.id", "e.actor_company_id").select(["e.id", "e.at", "e.name", "e.data", sql<string | null>`coalesce(p.name, c.name)`.as("who")]) // as Activity names them: the person, else their company (QA 15 Dec L-P3)
    .where("e.subject_type", "=", "project").where("e.subject_id", "=", projectId).where("e.name", "in", CHANGE_NAMES).orderBy("e.at", "desc").orderBy("e.id", "desc").limit(8).execute();
  const undone = new Set(rows.flatMap((r) => (r.name === "rule.undone" ? [String((r.data as { eventId?: string }).eventId)] : [])));
  return rows.map((r) => ({ id: r.id, at: r.at, name: r.name, says: ruleChangeWords(r.name, r.data as Record<string, unknown>), who: r.who, undone: undone.has(r.id) }));
}
export function ruleChangeWords(name: string, d: { name?: unknown; before?: unknown; switched?: unknown }): string {
  const rule = d.name ? `“${String(d.name)}”` : "a Rule";
  if (name === "rule.removed") return `Removed the Rule ${rule}`;
  if (name === "rule.undone") return `Undid a change to ${rule}`;
  if (d.switched) return `Switched ${d.switched === "on" ? "on" : "off"} ${rule}`;
  return d.before ? `Changed the Rule ${rule}` : `Set up the Rule ${rule}`;
}

/** Who has Rule work on their to-do list: whoever may post it or put it off, an owner or a manager (item 15); Home, My Work and the project count alike. */
export const seesRuleWork = (actor: Actor) => allowed(actor, "company.act", null).ok;

/** The work Rules put on the owner's to-do list (item 43): suggested, or held back from starting by a limit. */
export async function ruleToDos(companyId: string) {
  const rows = await db().selectFrom("project_rules as r").innerJoin("projects as p", "p.id", "r.project_id").select(["r.id", "r.watch", "r.host", "r.line", "r.work_title", "r.held_why", "p.code", "p.title"])
    .where("r.company_id", "=", companyId).where("p.company_id", "=", companyId).where("r.waiting", "=", true).where("r.active", "=", true).orderBy("r.crossed_at", "desc").execute(); // all of them: Home's "more" and each project's count agree (QA 15 Dec Q15-7)
  return rows.map((r) => ({ ruleId: r.id, title: r.work_title ?? ruleWords(r), rule: ruleWords(r), heldWhy: r.held_why, projectCode: r.code, projectTitle: r.title }));
}
