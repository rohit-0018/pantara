// The Studio's typeahead (design/29 §Typeahead): no model, a few indexed lookups, ranked together. `@` finds a listed company, `J-` one
// of this company's jobs, `#` a field or a trade to start from; plain words find the things the agent can do, the trades whose title
// fits, and the member's own earlier asks. Every list is what this actor may see: listed companies, its own jobs, open fields.
import { db } from "@/core/db/client";
import { likeTerm } from "@/core/text";
import { allowed } from "@/core/authz";
import type { Actor } from "@/core/session";

export type Suggestion = { kind: "do" | "start" | "company" | "job" | "field" | "recent"; label: string; fill: string; hint?: string; /** a trade picked: cut from it as written */ template?: string };

/** What the agent can be asked to do, as a sentence to start from; `gate` hides one this actor would be refused. */
export const VERBS: { label: string; fill: string; words: string; gate?: string }[] = [
  { label: "Break an idea into priced jobs", fill: "Break this into jobs: ", words: "cut break plan jobs idea build project steps", gate: "job.post" },
  { label: "Draft a job", fill: "Draft a job: ", words: "draft job write post listing", gate: "job.post" },
  { label: "Post a job", fill: "Post a job: ", words: "post job publish market hire", gate: "job.post" },
  { label: "What is waiting on me?", fill: "What is waiting on me?", words: "waiting todo next moves pending" },
  { label: "What am I owed?", fill: "What am I owed?", words: "owed money paid held balance invoice fund" },
  { label: "Where does my score stand?", fill: "Where does my score stand?", words: "score standing reputation record" },
  { label: "What does a field pay?", fill: "What does ", words: "price pay cost rate typical worth" },
  { label: "Who could do this work?", fill: "Who has delivered work in ", words: "supplier who find company hire" },
  { label: "Compare two companies", fill: "Compare @", words: "compare versus vs" },
  { label: "The best paid open jobs in a field", fill: "Which open jobs in ", words: "open jobs best paid top market" },
  { label: "Where a job stands", fill: "Where is J-", words: "status job where stands code" },
];

const TOKEN = /(^|\s)([@#]|J-)([\w-]*)$/i;
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

export async function suggest(raw: string, actor: Actor, limit = 8): Promise<Suggestion[]> {
  const q = raw.slice(0, 200);
  const verbs = VERBS.filter((v) => !v.gate || allowed(actor, v.gate as never, null).ok);
  if (!q.trim()) return verbs.slice(0, 5).map((v) => ({ kind: "do", label: v.label, fill: v.fill }));
  const tok = TOKEN.exec(q);
  const before = tok ? q.slice(0, tok.index + tok[1]!.length) : q;
  if (tok) {
    const sigil = tok[2]!.toUpperCase(); const term = tok[3] ?? "";
    if (sigil === "@") {
      const rows = await db().selectFrom("companies").select(["handle", "name", "demo"]).where("in_directory", "=", true).where("state", "=", "active")
        .where((eb) => eb.or([eb("handle", "ilike", `${likeTerm(term.toLowerCase())}%`), eb("name", "ilike", `${likeTerm(term)}%`), eb("name", "ilike", `% ${likeTerm(term)}%`)]))
        .orderBy("demo").orderBy("score", (o) => o.desc().nullsLast()).limit(limit).execute();
      return rows.map((c) => ({ kind: "company", label: c.name, hint: `@${c.handle}${c.demo ? " · demo" : ""}`, fill: `${before}@${c.handle} ` }));
    }
    if (sigil === "J-") {
      if (!actor.companyId) return [];
      const rows = await db().selectFrom("jobs").select(["code", "title", "state"]).where((eb) => eb.or([eb("company_id", "=", actor.companyId!), eb("holder_company_id", "=", actor.companyId!)]))
        .where("code", "ilike", `J-${likeTerm(term.toUpperCase())}%`).orderBy("created_at", "desc").limit(limit).execute();
      return rows.map((j) => ({ kind: "job", label: j.title, hint: `${j.code} · ${j.state}`, fill: `${before}${j.code} ` }));
    }
    const [fields, trades] = await Promise.all([
      db().selectFrom("fields").select(["id", "name"]).where("open", "=", true).where((eb) => eb.or([eb("name", "ilike", `%${likeTerm(term)}%`), eb("id", "ilike", `${likeTerm(term)}%`)])).orderBy("position").limit(4).execute(),
      tradesLike(term, actor, 4),
    ]);
    return [...fields.map((f) => ({ kind: "field" as const, label: f.name, hint: f.id, fill: `${before}${f.name} ` })), ...trades];
  }
  const ws = words(q);
  const last = ws[ws.length - 1] ?? "";
  const scored = verbs.map((v) => ({ v, n: ws.filter((w) => `${v.label} ${v.words}`.toLowerCase().split(/[^a-z0-9]+/).some((x) => x.startsWith(w))).length }))
    .filter((x) => x.n > 0 && (q.length < 24 || x.n >= 2)).sort((a, b) => b.n - a.n).slice(0, 3)
    .map(({ v }) => ({ kind: "do" as const, label: v.label, fill: v.fill }));
  const [trades, recent] = await Promise.all([
    last.length >= 3 ? tradesLike(q.trim().length > 40 ? last : q.trim(), actor, 3) : Promise.resolve([]),
    q.trim().length >= 3 && actor.companyId ? db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as t", "t.id", "u.thread_id").select(["u.body"]).distinct()
      .where("t.company_id", "=", actor.companyId).where("t.person_id", "=", actor.personId).where("u.role", "=", "member").where("u.body", "ilike", `%${likeTerm(q.trim())}%`).limit(3).execute() : Promise.resolve([]),
  ]);
  return [...scored, ...trades, ...recent.map((r) => ({ kind: "recent" as const, label: r.body.slice(0, 120), fill: r.body }))].slice(0, limit);
}

/** Trades whose title fits: this company's own first, then the platform's in open fields; a pick fills its title as the sentence. */
async function tradesLike(term: string, actor: Actor, limit: number): Promise<Suggestion[]> {
  if (!term.trim()) return [];
  const rows = await db().selectFrom("cut_templates as c").innerJoin("fields as f", "f.id", "c.field_id").select(["c.label", "c.title", "c.company_id", "f.name as field"]).where("f.open", "=", true)
    .where((eb) => eb.or([eb("c.source", "=", "platform"), ...(actor.companyId ? [eb("c.company_id", "=", actor.companyId)] : [])]))
    .where((eb) => eb.or([eb("c.title", "ilike", `%${likeTerm(term)}%`), eb(eb.val(term.toLowerCase()), "=", eb.fn.any("c.matches"))]))
    .limit(limit * 2).execute();
  return rows.sort((a, b) => Number(b.company_id === actor.companyId) - Number(a.company_id === actor.companyId)).slice(0, limit)
    .map((t) => ({ kind: "start", label: t.title, hint: t.company_id ? "your trade" : t.field, fill: t.title, template: t.label }));
}
