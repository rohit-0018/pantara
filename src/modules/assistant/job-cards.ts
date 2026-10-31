// The asking company's ongoing jobs as the Studio's cards: both sides of its work, from the work list's own rules (design/29 §Job cards).
import { db } from "@/core/db/client";
import { fmt } from "@/core/money";
import type { JobCard } from "@/core/agent/turns";
import { workList } from "@/modules/jobs/queries";
import { STATE_LABEL } from "@/modules/jobs/schema";

const ONGOING = ["open", "accepted", "delivered", "disputed"];
const ABOUT = 280;

export async function ongoingCards(companyId: string, f: { text?: string; state?: string; code?: string; codes?: string[]; ids?: string[] } = {}): Promise<JobCard[]> {
  const state = f.state && ONGOING.includes(f.state) ? f.state : undefined;
  const term = f.text?.trim().toLowerCase();
  const rows = (await workList(companyId, { state }, { offered: false })).rows
    .filter((r) => ONGOING.includes(r.state) && (!f.code || r.code === f.code) && (!f.codes || f.codes.includes(r.code)) && (!f.ids || f.ids.includes(r.id)) && (!term || `${r.code} ${r.title}`.toLowerCase().includes(term)));
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [more, held] = await Promise.all([
    db().selectFrom("jobs as j").leftJoin("projects as p", "p.id", "j.project_id").select(["j.id", "j.description", "j.criteria", "p.code as project_code", "p.title as project_title"]).where("j.id", "in", ids).execute(),
    db().selectFrom("holds").select(["job_id", "amount", "currency"]).where("job_id", "in", ids).where("state", "=", "held").execute(),
  ]);
  const extra = new Map(more.map((m) => [m.id, m])); const money = new Map(held.map((h) => [h.job_id, h]));
  return rows.map((r): JobCard => {
    const m = extra.get(r.id); const h = money.get(r.id);
    return {
      id: r.id, code: r.code, title: r.title, href: `/jobs/${r.code}`, state: r.state, stateWord: STATE_LABEL[r.state] ?? r.state, side: r.mine ? "working" : "posted", field: r.field_name,
      price: String(r.price), currency: r.currency, deadline: r.deadline ? new Date(r.deadline).toISOString() : null, posted: new Date(r.posted_at ?? Date.now()).toISOString(),
      project: m?.project_code ? { code: m.project_code, title: m.project_title ?? m.project_code } : null,
      other: r.mine ? r.poster_name : r.holder_name ?? null, about: (m?.description ?? "").trim().slice(0, ABOUT), checks: Array.isArray(m?.criteria) ? m.criteria.length : 0,
      held: h ? fmt(BigInt(h.amount), h.currency) : null, next: r.move ? `your move: ${r.move}` : r.waitsOn ? `waiting on ${r.waitsOn}` : null,
    };
  });
}
