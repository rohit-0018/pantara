// The Studio's typeahead (design/29 §Typeahead, reworked 2026-11-28: "the suggestions are completely broken"): no model, a few indexed
// lookups. It completes what the member is writing and never takes it over, as Claude's box does:
// - `/` lists everything the Studio can do, narrowed by the words after it (a command menu);
// - `@` a listed company, `J-` one of this company's jobs, `#` a field or a trade to start from;
// - a message just begun (three words at most) is offered the actions its words start; a sentence under way is offered only what
//   completes it: a trade whose title holds the phrase, an earlier ask of the member's that starts the same way, and, under an answer, the
//   answer turned into jobs when the words ask for that ("create a plan for this"). Small words never match ("a", "for", "this").
// Every list is what this actor may see: listed companies, its own jobs, open fields, the actions it may take.
import { db } from "@/core/db/client";
import { likeTerm } from "@/core/text";
import { allowed } from "@/core/authz";
import type { Actor } from "@/core/session";

export type Suggestion = { kind: "do" | "start" | "company" | "job" | "field" | "recent"; label: string; fill: string; hint?: string; /** a trade picked: cut from it as written */ template?: string;
  /** an action's line: what it does, in a few words */ about?: string; /** an action's own icon (ui/icons) */ icon?: string };

/** What the agent can be asked to do, as a sentence to start from; `gate` hides one this actor would be refused. */
export const VERBS: { label: string; fill: string; words: string; gate?: string; about: string; icon: string }[] = [
  { label: "Break an idea into priced jobs", fill: "Break this into jobs: ", words: "cut break plan jobs idea build project steps", gate: "job.post", about: "A goal becomes a plan of jobs, each with a price", icon: "all" },
  { label: "Draft a job", fill: "Draft a job: ", words: "draft job write post listing", gate: "job.post", about: "Written up and saved, nothing posted yet", icon: "doc" },
  { label: "Post a job", fill: "Post a job: ", words: "post job publish market hire", gate: "job.post", about: "On the market once you confirm the card", icon: "market" },
  { label: "What is waiting on me?", fill: "What is waiting on me?", words: "waiting todo next moves pending", about: "What needs you now, across your work", icon: "bell" },
  { label: "What am I owed?", fill: "What am I owed?", words: "owed money paid held balance invoice fund", about: "Money held, due and paid to you", icon: "money" },
  { label: "Where does my score stand?", fill: "Where does my score stand?", words: "score standing reputation record", about: "Your trust score and what moves it", icon: "chart" },
  { label: "What does a field pay?", fill: "What does ", words: "price pay cost rate typical worth", about: "Settled prices for a kind of work", icon: "search" },
  { label: "Who could do this work?", fill: "Who has delivered work in ", words: "supplier who find company hire", about: "Companies that have delivered it", icon: "people" },
  { label: "Compare two companies", fill: "Compare @", words: "compare versus vs", about: "Side by side, from their records", icon: "building" },
  { label: "The best paid open jobs in a field", fill: "Which open jobs in ", words: "open jobs best paid top market", about: "Open work on the market, best paid first", icon: "flame" },
  { label: "Where a job stands", fill: "Where is J-", words: "status job where stands code", about: "One job's state, by its code", icon: "work" },
];
const asAction = (v: (typeof VERBS)[number]): Suggestion => ({ kind: "do", label: v.label, fill: v.fill, about: v.about, icon: v.icon });

const TOKEN = /(^|\s)([@#]|J-)([\w-]*)$/i;
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** Words too common to say what the member wants: never matched against anything. */
const SMALL = new Set("a an and are as at be but by can do for from get have help how i if in is it its let lets me my of on or our please so some that the their them then there these they this to up us want was we what when where which who why will with would you your".split(" "));
export const meaning = (s: string) => words(s).filter((w) => w.length >= 2 && !SMALL.has(w));
/** "create a plan for this", "turn that into jobs": the words ask for the answer above to become work. */
const PLAN_IT = /\b(plan|jobs?|break|cut|steps|project|hire|post)\b/i;
const POINTS_BACK = /\b(this|that|it|above|these|those)\b|\bthe answer\b/i;
export const FROM_ANSWER: Suggestion = { kind: "do", label: "Turn the answer above into a plan of priced jobs", fill: "Break the answer above into a plan of priced jobs.", about: "From what this conversation just said", icon: "all" };

/** The actions every meaningful word of `ws` starts a word of, in the list's order. */
function actionsFor(ws: string[], verbs: typeof VERBS): Suggestion[] {
  return verbs.filter((v) => { const own = words(`${v.label} ${v.words}`); return ws.every((w) => own.some((x) => x.startsWith(w))); })
    .map(asAction);
}

/** `slash`: the command menu (the member typed "/"). `after`: the conversation already has an answer the words may point back at. */
export async function suggest(raw: string, actor: Actor, limit = 8, o: { slash?: boolean; after?: boolean } = {}): Promise<Suggestion[]> {
  const q = raw.slice(0, 200);
  const verbs = VERBS.filter((v) => !v.gate || allowed(actor, v.gate as never, null).ok);
  if (o.slash) { const ws = meaning(q); return (ws.length ? actionsFor(ws, verbs) : verbs.map(asAction)).slice(0, 12); }
  if (!q.trim()) return [];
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
  const ws = meaning(q);
  const begun = words(q).length <= 3 && q.trim().length <= 30; // a message just begun: the actions its words start are offered
  const fromAnswer = o.after && PLAN_IT.test(q) && POINTS_BACK.test(q) && allowed(actor, "job.post" as never, null).ok ? [FROM_ANSWER] : [];
  const actions = begun && ws.length ? actionsFor(ws, verbs).slice(0, 3) : [];
  const phrase = q.trim();
  const [trades, recent] = await Promise.all([
    phrase.length >= 4 && ws.length ? tradesLike(begun ? phrase : ws.slice(-2).join(" "), actor, 3) : Promise.resolve([]),
    // an earlier ask of the member's that starts the same way, as a completion
    phrase.length >= 4 && actor.companyId ? db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as t", "t.id", "u.thread_id").select(["u.body"]).distinct()
      .where("t.company_id", "=", actor.companyId).where("t.person_id", "=", actor.personId).where("u.role", "=", "member")
      .where("u.body", "ilike", `${likeTerm(phrase)}%`).where("u.body", "!=", phrase).limit(3).execute() : Promise.resolve([]),
  ]);
  return [...fromAnswer, ...actions, ...trades, ...recent.map((r) => ({ kind: "recent" as const, label: r.body.slice(0, 120), fill: r.body }))].slice(0, limit);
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
