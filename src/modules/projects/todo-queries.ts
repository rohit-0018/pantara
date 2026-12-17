// The to-do list (Checklist 46): everything that needs the owner, in one place: companies asking to take a job (a decision), delivered work
// to sign off, the owner's own "You" jobs with their forms and links, Rule work waiting for a yes, Ideas waiting for a yes, Pantara AI
// pieces that failed and jobs with no price. Each item has its options, Pantara AI's recommendation, the cost, the deadline and one-tap
// answers. Home combines every project's list (todosAcross). Read from stored rows; the project's own company only.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { fmt, takeRate } from "@/core/money";
import type { Workspace } from "./workspace-queries";

export type TodoKind = "decide" | "sign_off" | "route" | "yours" | "rule" | "repeat" | "idea" | "suggested" | "failed" | "price";
export type TodoAnswer = { label: string; href: string; /** the one Pantara AI recommends */ recommended?: true };
export type Todo = {
  key: string; kind: TodoKind; title: string; about: string;
  options: string[]; recommendation: string | null; cost: string | null; deadline: Date | null;
  answers: TodoAnswer[]; ready?: { label: string; href: string }[]; readyNotes?: string[];
  projectCode: string; projectTitle: string;
};

const DAY = 86_400_000;
const ROUTE_SAYS: Record<string, string> = { team: "your team", known: "people you know", chosen: "the company you chose", market: "the Market" };
const AUTO_APPROVE_DAYS = 3; // delivered work not answered in 3 days is approved (the fee rules)
const withFee = (minor: bigint, currency: string) => fmt(minor + takeRate(minor), currency);
const KIND_ORDER: Record<TodoKind, number> = { sign_off: 0, decide: 1, route: 2, rule: 3, repeat: 4, idea: 5, suggested: 6, yours: 7, failed: 8, price: 9 };

/** One project's to-do list. `ws` is the project's workspace (the plans and their bricks) as the page already read it. */
export async function todoOf(project: { id: string; code: string; title: string; company_id: string }, actor: Actor, ws: Workspace[], now = new Date()): Promise<Todo[]> {
  if (actor.companyId !== project.company_id) return [];
  const p = { projectCode: project.code, projectTitle: project.title };
  const [jobs, asks, rules, ideas, repeats, suggested] = await Promise.all([
    db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id")
      .select(["j.id", "j.code", "j.title", "j.state", "j.price", "j.currency", "j.deadline", "j.delivered_at", "j.route", "j.route_next", "j.route_waiting_at"])
      .where("pj.project_id", "=", project.id).where("j.company_id", "=", project.company_id).where("j.state", "in", ["open", "delivered"]).execute(),
    db().selectFrom("project_jobs as pj").innerJoin("counter_offers as o", "o.job_id", "pj.job_id").innerJoin("companies as c", "c.id", "o.by_company_id")
      .leftJoin("job_shortlists as s", (j) => j.onRef("s.offer_id", "=", "o.id")) // Pantara AI's order and reasons (Checklist 59.2)
      .select(["o.job_id", "o.price", "o.currency", "c.name", "c.score", "s.rank", "s.reasons"]).where("pj.project_id", "=", project.id).where("o.state", "=", "proposed").execute(),
    db().selectFrom("project_rules").select(["id", "watch", "work_title", "held_why"]).where("project_id", "=", project.id).where("active", "=", true).where("waiting", "=", true).execute(),
    db().selectFrom("project_ideas").select(["id", "move", "noticed", "cost_minor", "cost_credits", "currency", "expected", "who", "created_at"]).where("project_id", "=", project.id).where("state", "=", "waiting").execute(),
    // a repeating plan's new period waits for a yes: switched to post on its own and held back by a limit, or never switched on (Part 5 item 58.2)
    db().selectFrom("studio_plans").select(["id", "title", "objective", "rows", "auto_post", "auto_held_why"]).where("project_id", "=", project.id).where("company_id", "=", project.company_id).where("cadence", "in", ["weekly", "monthly"]).execute(),
    // jobs the project's members suggested (Checklist 96): the owner or a manager adds them as bricks or sets them aside
    db().selectFrom("project_job_suggestions as s").innerJoin("persons as p", "p.id", "s.by_person_id").select(["s.id", "s.title", "s.why", "p.name", "p.email"]).where("s.project_id", "=", project.id).where("s.state", "=", "waiting").orderBy("s.created_at").execute(),
  ]);
  const out: Todo[] = [];
  for (const j of jobs) {
    const mine = asks.filter((a) => a.job_id === j.id);
    if (j.state === "open" && mine.length) {
      const best = [...mine].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || (b.score ?? -1) - (a.score ?? -1))[0]!;
      const why = Array.isArray(best.reasons) ? (best.reasons as string[]) : [];
      out.push({ ...p, key: `decide:${j.id}`, kind: "decide", title: `Pick who does "${j.title}"`, about: `${mine.length} ${mine.length === 1 ? "company asks" : "companies ask"} to take it.`,
        options: mine.slice(0, 4).map((a) => `${a.name}${a.price != null ? ` at ${fmt(BigInt(a.price), a.currency)}` : ""}`),
        recommendation: why.length ? `Pantara AI's pick, ${best.name}: ${why.slice(0, 3).join("; ")}.` : best.score != null ? `${best.name}: the strongest record of those asking (score ${best.score}).` : `${best.name} asked first.`,
        cost: withFee(BigInt(j.price), j.currency), deadline: j.deadline ? new Date(j.deadline as unknown as string) : null,
        answers: [{ label: `Choose ${best.name}`, href: `/jobs/${j.code}#asks`, recommended: true }, { label: "See everyone", href: `/jobs/${j.code}#asks` }] });
    }
    // a job offered at a step for 48 hours that nobody took, when the owner did not let it move on by itself (Checklist 50)
    if (j.state === "open" && j.route_waiting_at && !mine.length) {
      const next = (j.route_next as string[])[0] ?? "market";
      out.push({ ...p, key: `route:${j.id}`, kind: "route", title: `Nobody took "${j.title}" in 48 hours`, about: `It was offered to ${ROUTE_SAYS[j.route ?? ""] ?? "the people you chose"} and is back with you.`,
        options: [`Offer it to ${ROUTE_SAYS[next] ?? "the Market"}`, "Offer it to someone else"], recommendation: next === "market" ? "Put it on the Market: anyone who can do it sees it." : `Offer it to ${ROUTE_SAYS[next]} next.`,
        cost: withFee(BigInt(j.price), j.currency), deadline: j.deadline ? new Date(j.deadline as unknown as string) : null,
        answers: [{ label: `Offer it to ${ROUTE_SAYS[next] ?? "the Market"}`, href: `/jobs/${j.code}#route`, recommended: true }, { label: "Someone else", href: `/jobs/${j.code}#route` }] });
    }
    if (j.state === "delivered") {
      const by = j.delivered_at ? new Date(new Date(j.delivered_at as unknown as string).getTime() + AUTO_APPROVE_DAYS * DAY) : null;
      out.push({ ...p, key: `sign:${j.id}`, kind: "sign_off", title: `Sign off "${j.title}"`, about: "The work is delivered. Check it against what was agreed.",
        options: ["Confirm and pay", "Ask for changes"], recommendation: `Open the delivery and tick each check; confirm when they all hold. With no answer by the date shown it is approved and paid automatically.`,
        cost: withFee(BigInt(j.price), j.currency), deadline: by,
        answers: [{ label: "Check and confirm", href: `/jobs/${j.code}#deliver`, recommended: true }, { label: "Ask for changes", href: `/jobs/${j.code}#deliver` }] });
    }
  }
  for (const w of ws) for (const b of w.bricks ?? [...w.done, ...w.market]) {
    if (b.locked) continue;
    if (b.yours && !b.yours.done) out.push({ ...p, key: `you:${w.planId}:${b.seq}`, kind: "yours", title: b.title, about: "Only you can do this one.", options: ["Mark it done"], recommendation: null, cost: null,
      deadline: w.dues?.[b.seq] ? new Date(`${w.dues[b.seq]}T23:59:59Z`) : null, answers: [{ label: "Open it", href: `/projects/${project.code}/plans/${w.planId}#brick-${b.seq}`, recommended: true }], ready: b.yours.links, readyNotes: b.yours.ready });
    else if (b.ai?.work?.state === "failed") out.push({ ...p, key: `failed:${w.planId}:${b.seq}`, kind: "failed", title: `"${b.title}" did not finish`, about: "Pantara AI stopped; what it wrote is kept and no credits were taken.", options: ["Try again", "Give it to a person"], recommendation: "Try again: most stops are a busy moment.", cost: null, deadline: null, answers: [{ label: "Try again", href: `/projects/${project.code}/plans/${w.planId}#run`, recommended: true }] });
    else if (!b.postedJobId && !b.yours && b.ai?.by !== "ai" && b.price === null && !b.capital) out.push({ ...p, key: `price:${w.planId}:${b.seq}`, kind: "price", title: `Price "${b.title}"`, about: "It cannot be posted without a price.", options: ["Use the suggested price", "Set my own"], recommendation: b.suggested ? `${fmt(BigInt(b.suggested.price), b.suggested.currency)}, from ${b.suggested.n} settled jobs like it.` : null, cost: null, deadline: null, answers: [{ label: "Set a price", href: `/projects/${project.code}/plans/${w.planId}#brick-${b.seq}`, recommended: true }] });
  }
  for (const r of rules) out.push({ ...p, key: `rule:${r.id}`, kind: "rule", title: r.work_title ? `Rule: "${r.work_title}" waits for your yes` : `Your Rule on ${r.watch === "ai_mentions" ? "AI answers" : "the website checks"} waits for your yes`, about: r.held_why ?? "It found something and waits for your yes before acting.", options: ["Let it act", "Not this time"], recommendation: null, cost: null, deadline: null, answers: [{ label: "Review", href: `/projects/${project.code}#rules`, recommended: true }] });
  for (const r of repeats) {
    const waiting = (Array.isArray(r.rows) ? r.rows as { seq: number; repeatOf?: number; postedJobId?: string | null; by?: string; yours?: unknown }[] : []).filter((x) => x.repeatOf && !x.postedJobId && x.by !== "ai" && x.by !== "you" && !x.yours);
    if (!waiting.length || (r.auto_post && !r.auto_held_why)) continue; // posting on its own, nothing held: it is on its way
    const name = r.title ?? r.objective.slice(0, 80), n = waiting.length;
    out.push({ ...p, key: `repeat:${r.id}`, kind: "repeat", title: `"${name}" came round again: ${n === 1 ? "a job waits" : `${n} jobs wait`} for your yes`,
      about: r.auto_held_why ? `Pantara asks first: ${r.auto_held_why}` : "This plan repeats, and its new jobs wait for you to post them. You can let Pantara post them on their own, within your limits.",
      options: ["Post them", "Change the plan"], recommendation: null, cost: null, deadline: null, answers: [{ label: "Post them", href: `/projects/${project.code}/plans/${r.id}#run`, recommended: true }] });
  }
  for (const i of ideas) out.push({ ...p, key: `idea:${i.id}`, kind: "idea", title: i.move, about: `${i.noticed} It is over your limits, so it waits for you.`, options: ["Do it", "Not now"],
    recommendation: i.expected, cost: i.cost_minor != null ? withFee(BigInt(i.cost_minor), i.currency) : i.cost_credits != null ? `${i.cost_credits} credits` : null, deadline: null,
    answers: [{ label: "Do it", href: `/projects/${project.code}?idea=${i.id}#ideas`, recommended: true }, { label: "Not now", href: `/projects/${project.code}?idea=${i.id}#ideas` }] });
  for (const s of suggested) out.push({ ...p, key: `suggested:${s.id}`, kind: "suggested", title: s.title, about: `${s.name ?? s.email.split("@")[0]} suggests this job${s.why ? `: ${s.why}` : "."}`, options: ["Add it as a brick", "Not now"],
    recommendation: null, cost: null, deadline: null, answers: [{ label: "Decide", href: `/projects/${project.code}#people`, recommended: true }] });
  return out.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || (a.deadline?.getTime() ?? Infinity) - (b.deadline?.getTime() ?? Infinity));
}

/** A one-line summary for the section head. */
export const todoLine = (t: Todo[]) => (t.length ? `${t.length} ${t.length === 1 ? "thing needs" : "things need"} you${t.some((x) => x.kind === "sign_off") ? " · work to sign off" : ""}` : "Nothing needs you");
