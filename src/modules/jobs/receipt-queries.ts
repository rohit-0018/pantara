// A receipt for every finished brick (Checklist 50, Part 5 items 67-68): what was asked, who did it (a person or company on the Market,
// Pantara AI, or In-House: the owner's own team), who checked it and which checks passed, what was paid and when, and the result measured
// afterwards. Built from what happened here, never typed: the job, its criteria ticks and confirmation, its hold's release, the piece
// Pantara AI made and its credits, the owner's own job marked done, and the outcome kept for it (outcomes/jobs.ts: the website check or the
// plan's success measure before and after). Whoever may see the job sees its receipt; a plan's other bricks, its own company only.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { fmt } from "@/core/money";
import { jobByCode, criterionTicksOf, confirmationsOf, type Viewer } from "./queries";

const FINISHED = new Set(["confirmed", "paid"]);
const SITE_FIELDS = new Set(["FE", "DS", "GR"]);

export type DoerKind = "company" | "ai" | "in_house";
export const DOER_WORDS: Record<DoerKind, string> = { company: "A person or company on the Market", ai: "Pantara AI", in_house: "In-House: your own team" };

export type Measured = { says: string; kind: "website" | "plan"; unit: string | null; before: number | null; after: number | null; href: string | null; waiting: boolean };
export type Receipt = {
  code: string; title: string; asked: { scope: string; criteria: string[] };
  doneBy: { name: string; handle: string | null; kind: DoerKind } | null;
  checks: { text: string; passed: boolean; by: string[] }[]; checkedBy: string | null; confirmedBy: { name: string; at: Date } | null;
  paid: { minor: bigint; currency: string; at: Date | null; held: boolean; says?: string } | null; credits: { n: number; at: Date | null } | null; noCharge: boolean;
  measured: Measured | null; postedAt: Date | null; finishedAt: Date | null;
  /** what was paid and the result are the two sides' business: anyone else reads the receipt without them (QA 18 Dec H3) */ sidesOnly?: boolean;
  /** where the brick sits, for the way back */ back: { href: string; label: string };
  /** the kind of brick, for what the outcomes library says about work like it */ of: { fieldId: string; typeCode: string | null; currency: string };
};

const fmtN = (x: number) => (Number.isInteger(x) ? x.toLocaleString("en-GB") : x.toFixed(1));
/** The result in words from a kept outcome: before and after, or that it is still to be measured. */
export function measuredOf(o: { measure_kind: string | null; measure_unit: string | null; before_value: unknown; after_value: unknown; measure_href: string | null } | undefined): Measured | null {
  if (!o?.measure_kind) return null;
  const kind = o.measure_kind as "website" | "plan";
  const before = o.before_value === null || o.before_value === undefined ? null : Number(o.before_value), after = o.after_value === null || o.after_value === undefined ? null : Number(o.after_value);
  const v = (x: number) => (kind === "website" ? `${fmtN(x)}/100` : `${fmtN(x)}${o.measure_unit ? ` ${o.measure_unit}` : ""}`);
  const what = kind === "website" ? "Website check" : "Success measure";
  const says = after !== null ? `${what}: ${before !== null ? `${v(before)} before, ` : ""}${v(after)} after.`
    : before !== null ? `${what}: ${v(before)} before. It is measured again after the work${kind === "website" ? ": the site is checked again a day after it finished" : ", once you record the result on the plan"}.`
    : kind === "website" ? "Measured at the next website check." : "Measured once you record the plan's result.";
  return { says, kind, unit: o.measure_unit, before, after, href: o.measure_href, waiting: after === null };
}

async function outcomeOf(source: string) {
  return db().selectFrom("outcomes").select(["measure_kind", "measure_unit", "before_value", "after_value", "measure_href"]).where("source", "=", source).executeTakeFirst();
}

type HoldLite = { amount: unknown; currency: string; state: string; released_at: unknown; payee_minor: unknown; fee_minor: unknown };
/** What was paid as each side reads it (QA 18 Dec H2): the poster what left it, the holder what reached it after the fee; a refund, a split
 *  or money never paid in says so, never "held". */
export function paidFor(side: "poster" | "holder", hold: HoldLite | undefined, job: { price: bigint; currency: string }): NonNullable<Receipt["paid"]> {
  if (!hold) return { minor: job.price, currency: job.currency, at: null, held: false };
  const c = hold.currency, amount = BigInt(hold.amount as string), at = hold.released_at ? new Date(hold.released_at as string) : null;
  const payee = hold.payee_minor === null ? null : BigInt(hold.payee_minor as string), fee = BigInt((hold.fee_minor as string | null) ?? 0);
  switch (hold.state) {
    case "released": return side === "holder" ? { minor: payee ?? job.price, currency: c, at, held: false, says: payee !== null && payee < job.price ? "to you, after the fee" : "to you" } : { minor: amount, currency: c, at, held: false };
    case "split": {
      const out = (payee ?? 0n) + fee;
      return side === "holder" ? { minor: payee ?? 0n, currency: c, at, held: false, says: "to you after the fee, on an operator's split" }
        : { minor: out, currency: c, at, held: false, says: `on an operator's split, ${fmt(amount - out, c)} came back to you` };
    }
    case "refunded": return { minor: side === "holder" ? 0n : amount, currency: c, at: null, held: false, says: side === "holder" ? "refunded to the poster" : "refunded to you" };
    case "frozen": return { minor: side === "holder" ? job.price : amount, currency: c, at: null, held: false, says: "frozen while a dispute is decided" };
    case "held": return { minor: side === "holder" ? job.price : amount, currency: c, at: null, held: true };
    default: return { minor: side === "holder" ? job.price : amount, currency: c, at: null, held: false, says: "never paid in" }; // pending or cancelled
  }
}

export async function receiptOf(code: string, viewer: Viewer): Promise<Receipt | null> {
  const job = await jobByCode(code, viewer);
  if (!job || !FINISHED.has(job.state)) return null;
  const [ticks, confirms, holder, hold, kept] = await Promise.all([
    criterionTicksOf(job.id, viewer), confirmationsOf(job.id),
    job.holder_company_id ? db().selectFrom("companies").select(["name", "handle"]).where("id", "=", job.holder_company_id).executeTakeFirst() : null,
    db().selectFrom("holds").select(["amount", "currency", "state", "released_at", "payee_minor", "fee_minor"]).where("job_id", "=", job.id).where("state", "<>", "failed").orderBy("created_at", "desc").limit(1).executeTakeFirst(),
    outcomeOf(`job:${job.id}`),
  ]);
  const criteria = (Array.isArray(job.criteria) ? job.criteria : []) as ({ text: string } | string)[];
  const texts = criteria.map((c) => (typeof c === "string" ? c : c.text));
  const confirmedAt = job.confirmed_at ? new Date(job.confirmed_at as unknown as string) : null;
  const side = job.viewerIsPoster ? "poster" : job.viewerIsHolder ? "holder" : null;
  let measured = side ? measuredOf(kept) : null;
  // not kept in the library yet (it is, within minutes of confirming): website work reads the checks before and after directly
  if (side && !kept && SITE_FIELDS.has(job.field_id) && confirmedAt) {
    const scans = await db().selectFrom("visibility_scans").select(["findings", "done_at", "site"]).where("company_id", "=", job.company_id).where("state", "=", "done").orderBy("done_at").execute();
    const score = (s: (typeof scans)[number]) => ((s.findings ?? {}) as { score?: number }).score ?? null;
    const posted = job.posted_at ? new Date(job.posted_at as unknown as string) : confirmedAt;
    const before = [...scans].reverse().find((s) => s.done_at && new Date(s.done_at as unknown as string) <= posted);
    const after = scans.find((s) => s.done_at && new Date(s.done_at as unknown as string) > confirmedAt);
    if (before || after) measured = measuredOf({ measure_kind: "website", measure_unit: "out of 100", before_value: before ? score(before) : null, after_value: after ? score(after) : null, measure_href: (after ?? before)?.site ? `/seo/site?site=${encodeURIComponent((after ?? before)!.site!)}` : null });
  }
  const sides = new Set(ticks.map((t) => t.person ?? "Signed"));
  return {
    code: job.code, title: job.title, asked: { scope: job.description ?? "", criteria: texts },
    doneBy: holder ? { name: holder.name, handle: holder.handle, kind: "company" } : null,
    checks: texts.map((text, i) => { const by = ticks.filter((t) => t.criterion === i), cos = new Set(by.map((t) => t.by_company_id)); return { text, passed: !ticks.length || cos.size >= 2 || cos.has(job.company_id), by: by.map((t) => t.person ?? "Signed") }; }), // as outcomes' checksPassed counts it (QA 18 Dec E-OUT4)
    checkedBy: sides.size ? [...sides].join(" and ") : confirms[0]?.name ?? null,
    confirmedBy: confirms[0] ? { name: confirms[0].name, at: new Date(confirms[0].at as unknown as string) } : null,
    paid: side ? paidFor(side, hold, job) : null,
    credits: null, noCharge: false, sidesOnly: !side,
    measured, postedAt: job.posted_at ? new Date(job.posted_at as unknown as string) : null, finishedAt: confirmedAt,
    back: { href: `/jobs/${job.code}`, label: "The job" }, of: { fieldId: job.field_id, typeCode: job.job_type_code ?? null, currency: job.currency },
  };
}

type PlanRowLite = { seq: number; title: string; fieldId?: string; typeCode?: string | null; currency?: string; scope?: string | null; criteria?: string[]; postedJobId?: string | null; by?: string; ai?: unknown; doneAt?: string | null };

/** The receipt of one brick of a plan: a posted job sends to the job's own receipt; a piece Pantara AI made and the owner's own job marked
 *  done have theirs here. The plan's own company only; null while the brick is not finished. */
export async function brickReceiptOf(planId: string, seq: number, actor: Pick<Actor, "companyId" | "companyName">): Promise<Receipt | { jobCode: string } | null> {
  if (!actor.companyId) return null;
  const p = await db().selectFrom("studio_plans as s").leftJoin("projects as pr", "pr.id", "s.project_id").select(["s.id", "s.rows", "s.created_at", "pr.code"]).where("s.id", "=", planId).where("s.company_id", "=", actor.companyId).executeTakeFirst();
  if (!p) return null;
  const r = ((Array.isArray(p.rows) ? p.rows : []) as PlanRowLite[]).find((x) => x.seq === seq);
  if (!r) return null;
  if (r.postedJobId) {
    const j = await db().selectFrom("jobs").select(["code", "state"]).where("id", "=", r.postedJobId).where("company_id", "=", actor.companyId).executeTakeFirst();
    return j && FINISHED.has(j.state) ? { jobCode: j.code } : null;
  }
  const criteria = r.criteria ?? [];
  const back = { href: p.code ? `/projects/${p.code}/plans/${planId}#brick-${seq}` : `/studio/${planId}`, label: "The plan" };
  const base = { code: `#${seq}`, title: r.title, asked: { scope: r.scope ?? "", criteria }, confirmedBy: null, paid: null, back, of: { fieldId: r.fieldId ?? "GN", typeCode: r.typeCode ?? null, currency: r.currency ?? "GBP" } };
  if (r.by === "ai" && r.ai) {
    const w = await db().selectFrom("studio_ai_works").select(["id", "credits", "created_at", "finished_at"]).where("plan_id", "=", planId).where("seq", "=", seq).where("company_id", "=", actor.companyId).where("state", "=", "done").where("root_id", "is", null).orderBy("finished_at", "desc").limit(1).executeTakeFirst();
    if (!w) return null;
    const kept = await outcomeOf(`ai:${w.id}`);
    const at = w.finished_at ? new Date(w.finished_at as unknown as string) : null;
    return { ...base, doneBy: { name: "Pantara AI", handle: null, kind: "ai" }, checks: criteria.map((text) => ({ text, passed: true, by: ["Pantara AI"] })), checkedBy: "Pantara AI made it to these checks; you review it before you use it",
      credits: { n: w.credits, at }, noCharge: w.credits === 0, measured: measuredOf(kept), postedAt: new Date(w.created_at as unknown as string), finishedAt: at };
  }
  if (r.by === "you" && r.doneAt) {
    const kept = await outcomeOf(`own:${planId}:${seq}`);
    const at = new Date(r.doneAt);
    return { ...base, doneBy: { name: actor.companyName ? `In-House: ${actor.companyName}` : "In-House", handle: null, kind: "in_house" }, checks: criteria.map((text) => ({ text, passed: true, by: ["you"] })), checkedBy: "You, when you marked it done",
      credits: null, noCharge: true, measured: measuredOf(kept), postedAt: new Date(p.created_at as unknown as string), finishedAt: at };
  }
  return null;
}
