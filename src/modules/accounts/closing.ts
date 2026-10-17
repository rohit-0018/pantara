// What closing an account does to each company the person is on (SPEC §Account · 14, §Settings · 8). One reading, used by the close
// panel before anything is pressed, by the act that schedules the close, and again by the job that runs it a week later, so all three
// say the same thing about the same rows.
import { db, type Db, type Tx } from "@/core/db/client";

type Co = { id: string; name: string; handle: string; kind: string };
export type ClosingPlan = {
  /** the person is its only owner and its only member: it closes with the account (kept as a row, never listed, cannot act) */
  closes: Co[];
  /** the person is its only owner and other people are on it: one of them must take it first */
  handOver: (Co & { others: string[] })[];
  /** somebody else owns it too: the person simply leaves it */
  leaves: Co[];
  /** live work on a company that would close: a job still being done, or money still held on it */
  live: { code: string; title: string; held: boolean }[];
};

const LIVE = ["accepted", "delivered", "disputed"];

export async function closingPlan(q: Db | Tx, personId: string): Promise<ClosingPlan> {
  const mine = await q.selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id")
    .select(["c.id", "c.name", "c.handle", "c.kind", "m.role"])
    .where("m.person_id", "=", personId).where("m.removed_at", "is", null).where("c.state", "<>", "closed").orderBy("m.created_at").execute();
  const ids = mine.map((m) => m.id);
  const others = ids.length ? await q.selectFrom("memberships as m").innerJoin("persons as p", "p.id", "m.person_id")
    .select(["m.company_id", "m.role", "p.name", "p.email"])
    .where("m.company_id", "in", ids).where("m.removed_at", "is", null).where("m.person_id", "<>", personId).where("p.state", "<>", "deleted").orderBy("m.created_at").execute() : [];
  const plan: ClosingPlan = { closes: [], handOver: [], leaves: [], live: [] };
  for (const m of mine) {
    const co = { id: m.id, name: m.name, handle: m.handle, kind: m.kind };
    const rest = others.filter((o) => o.company_id === m.id);
    if (m.role !== "owner" || rest.some((o) => o.role === "owner")) plan.leaves.push(co);
    else if (rest.length) plan.handOver.push({ ...co, others: rest.map((o) => o.name ?? o.email) });
    else plan.closes.push(co);
  }
  const closing = plan.closes.map((c) => c.id);
  if (closing.length) {
    // a counterparty is owed either way: work still being done for or by the company, and money held on it until released or refunded
    const working = await q.selectFrom("jobs").select(["id", "code", "title"]).where("state", "in", LIVE)
      .where((eb) => eb.or([eb("company_id", "in", closing), eb("holder_company_id", "in", closing)])).orderBy("posted_at").execute();
    const holding = await q.selectFrom("holds as h").innerJoin("jobs as j", "j.id", "h.job_id").select(["j.id", "j.code", "j.title"])
      .where("h.state", "in", ["held", "frozen"])
      .where((eb) => eb.or([eb("h.payer_company_id", "in", closing), eb("h.payee_company_id", "in", closing)])).orderBy("j.posted_at").execute();
    const held = new Set(holding.map((h) => h.id));
    const seen = new Set<string>();
    for (const j of [...working, ...holding]) {
      if (seen.has(j.id)) continue;
      seen.add(j.id);
      plan.live.push({ code: j.code, title: j.title, held: held.has(j.id) });
    }
  }
  return plan;
}

const list = (xs: string[]) => xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} or ${xs.at(-1)}`;

/** Why the account cannot close yet, in words, or null when nothing stands in the way. */
export function closingBlocked(plan: ClosingPlan): string | null {
  const why: string[] = [];
  for (const c of plan.handOver) {
    why.push(`You are the only owner of ${c.name}. Hand it over to ${list(c.others)} first (Company and people → Hand ownership over), or remove the others if the company should close with you.`);
  }
  if (plan.live.length) {
    const jobs = plan.live.map((j) => `${j.code} "${j.title}"${j.held ? " (money held)" : ""}`);
    why.push(`${plan.live.length === 1 ? "This job is" : "These jobs are"} still live: ${jobs.join(", ")}. Close the account once ${plan.live.length === 1 ? "it is" : "each is"} confirmed and settled, handed back or refunded.`);
  }
  return why.length ? why.join(" ") : null;
}

/** The same plan for a page: read outside any transaction. */
export const closingPlanFor = (personId: string) => closingPlan(db(), personId);
