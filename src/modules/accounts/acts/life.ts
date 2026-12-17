// Pantara Life acts (Checklist 82-83, design/58): accounts.answerLife (the first-time questions, one at a time, each skippable),
// accounts.saveLife (the whole card with each line's audience), accounts.draftLife (Pantara AI drafts the card's line again from the answers
// and the person's links), accounts.setCofounding (the "Open to co-founding" switch) and accounts.askIntro (an introduction request, the one
// way looking at someone tells them anything). Posting and taking down are accounts.postSocialCard: it is the same card.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { notify } from "@/core/notify";
import { CURRENCIES } from "@/core/money";
import type { Tx } from "@/core/db/client";
import { LIFE_KEYS, LIFE_LINE_KEYS, LOOKING, PACE, RISK, SETTING, WORK_ROLES, AUDIENCES, MAX_LIST, draftLine, readableLife, type LifeQuestion } from "../cards";
import { lifeFrom } from "../life-queries";

const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters.`);
const list = (max: number) => z.array(text(max)).max(MAX_LIST, `Up to ${MAX_LIST} in each list.`).default([]);
const keys = <T extends Record<string, unknown>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const Looking = z.array(z.enum(LOOKING.map((l) => l.key) as [string, ...string[]])).max(LOOKING.length).default([]);
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "A date like 2027-03-01.");
const Minor = z.string().regex(/^\d{1,15}$/, "An amount in whole minor units.");

/** Every answer field; a question reads only its own. */
const Fields = {
  lookingFor: Looking, introTo: text(160).optional(),
  building: text(160).optional(), joinSomething: z.boolean().default(false),
  offer: text(300).optional(),
  hours: z.number().int().min(0).max(100).nullable().optional(), from: Day.nullable().optional(), moneyMinor: Minor.nullable().optional(), currency: z.enum(CURRENCIES).optional(), wouldMove: z.boolean().nullable().optional(),
  pace: z.enum(keys(PACE)).nullable().optional(), risk: z.enum(keys(RISK)).nullable().optional(), setting: z.enum(keys(SETTING)).nullable().optional(), roles: z.array(z.enum(keys(WORK_ROLES))).max(4).default([]),
  hobbies: list(60), causes: list(60), sports: list(60), places: list(80),
};
type F = z.infer<z.ZodObject<typeof Fields>>;

/** The columns one question writes. */
function columnsFor(q: LifeQuestion, f: F) {
  switch (q) {
    case "looking": return { looking_for: f.lookingFor, intro_to: f.lookingFor.includes("intro") ? f.introTo || null : null };
    case "building": return { building: f.joinSomething ? null : f.building || null, join_something: f.joinSomething };
    case "offer": return { offer: f.offer || null };
    case "commit": return { commit_hours: f.hours ?? null, commit_from: f.from ?? null, commit_money_minor: f.moneyMinor ?? null, commit_currency: f.moneyMinor ? f.currency ?? "GBP" : null, would_move: f.wouldMove ?? null };
    case "style": return { pace: f.pace ?? null, risk: f.risk ?? null, setting: f.setting ?? null, work_roles: f.roles };
    case "outside": return { hobbies: f.hobbies, causes: f.causes, sports: f.sports, places: f.places };
  }
}

/** The person's card row, made the first time they open Pantara Life, held for the change. */
async function cardRow(tx: Tx, personId: string) {
  await tx.insertInto("social_cards").values({ person_id: personId }).onConflict((oc) => oc.column("person_id").doNothing()).execute();
  return tx.selectFrom("social_cards").selectAll().where("person_id", "=", personId).forUpdate().executeTakeFirstOrThrow();
}
const linksOf = (tx: Tx, personId: string) => tx.selectFrom("social_links").select("kind").where("person_id", "=", personId).execute();

export const answerLife = defineAct({
  name: "accounts.answerLife",
  input: z.object({ question: z.enum([...LIFE_KEYS, "rest"] as unknown as [string, ...string[]]), skip: z.boolean().default(false), ...Fields }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const was = await cardRow(tx, actor.personId);
    if (was.asked_at) return did("Your questions are done. Change any answer on your card.", { href: "/life" });
    const q = input.question as LifeQuestion | "rest";
    if (q === "rest" && !input.skip) throw new Refused("Answer one question at a time, or skip the rest.", "input");
    const answered = q === "rest" ? [...LIFE_KEYS] : [...new Set([...(was.answered as string[]), q])];
    const set: Record<string, unknown> = { answered, updated_at: new Date() };
    if (q !== "rest" && !input.skip) Object.assign(set, columnsFor(q, input as F));
    const done = LIFE_KEYS.every((k) => answered.includes(k));
    if (done) set.asked_at = new Date();
    await tx.updateTable("social_cards").set(set as never).where("person_id", "=", actor.personId).execute();
    // the last answer: Pantara AI drafts the card's line from the answers and the person's links, unless they wrote one themselves
    let drafted = false;
    if (done) {
      const now = await tx.selectFrom("social_cards").selectAll().where("person_id", "=", actor.personId).executeTakeFirstOrThrow();
      const line = !now.line || now.drafted_at ? draftLine(lifeFrom(now as never), await linksOf(tx, actor.personId)) : null;
      if (line) { await tx.updateTable("social_cards").set({ line, drafted_at: new Date() }).where("person_id", "=", actor.personId).execute(); drafted = true; }
    }
    await emit({ name: input.skip ? "life.question_skipped" : "life.question_answered", subjectType: "person", subjectId: actor.personId, data: { question: q } });
    if (!done) return did(input.skip ? "Skipped." : "Saved.", { href: "/life" });
    return did(drafted ? "Done. Pantara AI drafted your card from your answers: check it, then post it when you are ready. Only you see it until then." : "Done. Only you see your card until you post it.", { href: "/life" });
  },
});

export const saveLife = defineAct({
  name: "accounts.saveLife",
  input: z.object({ line: text(160).optional(), ...Fields, cofounding: z.boolean().default(false),
    investments: z.array(z.object({ name: text(120).min(1, "Name the company."), year: z.number().int().min(1950).max(2100).nullable().default(null), note: text(160).nullable().default(null) })).max(20).default([]),
    shown: z.record(z.enum(LIFE_LINE_KEYS as [string, ...string[]]), z.enum(AUDIENCES)).default({}) }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const was = await cardRow(tx, actor.personId);
    const cols = LIFE_KEYS.reduce((a, q) => ({ ...a, ...columnsFor(q, input as F) }), {} as Record<string, unknown>);
    const shown = { ...((was.shown && typeof was.shown === "object" ? was.shown : {}) as Record<string, unknown>), ...input.shown };
    // a line they typed is theirs: Pantara AI's draft mark goes with it
    const line = input.line || null, drafted = line !== null && line === was.line ? was.drafted_at : null;
    await tx.updateTable("social_cards").set({ ...cols, line, drafted_at: drafted, cofounding: input.cofounding, investments: JSON.stringify(input.investments), shown: JSON.stringify(shown), updated_at: new Date() } as never).where("person_id", "=", actor.personId).execute();
    await emit({ name: "social_card.saved", subjectType: "person", subjectId: actor.personId, data: { life: true } });
    return did(was.posted_at ? "Saved. Your posted card shows it now, line by line as you chose." : "Saved. Only you see it until you post it.", { href: "/life" });
  },
});

export const draftLife = defineAct({
  name: "accounts.draftLife",
  input: z.object({}),
  requires: "verified",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const was = await cardRow(tx, actor.personId);
    const line = draftLine(lifeFrom(was as never), await linksOf(tx, actor.personId));
    if (!line) throw new Refused("Answer a question or two first: Pantara AI drafts your card from what you say and the links you added.", "empty");
    await tx.updateTable("social_cards").set({ line, drafted_at: new Date(), updated_at: new Date() }).where("person_id", "=", actor.personId).execute();
    await emit({ name: "life.drafted", subjectType: "person", subjectId: actor.personId });
    return did(`Drafted: "${line}" Change it as you like.`, { href: "/life" });
  },
});

export const setCofounding = defineAct({
  name: "accounts.setCofounding",
  input: z.object({ on: z.boolean() }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    await cardRow(tx, actor.personId);
    await tx.updateTable("social_cards").set({ cofounding: input.on, updated_at: new Date() }).where("person_id", "=", actor.personId).execute();
    await emit({ name: "life.cofounding_set", subjectType: "person", subjectId: actor.personId, data: { on: input.on } });
    return did(input.on ? "Open to co-founding: it shows on your card to whom that line is for." : "No longer shown as open to co-founding.", { href: "/life" });
  },
});

export const askIntro = defineAct({
  name: "accounts.askIntro",
  input: z.object({ personId: z.string().uuid(), note: text(400).optional() }),
  requires: "verified",
  rate: { gate: "invites", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    if (input.personId === actor.personId) throw new Refused("That is your own card.", "self");
    // only someone whose posted card this member may read: a card kept to themselves is never reached through Pantara Life
    const c = await tx.selectFrom("social_cards").selectAll().where("person_id", "=", input.personId).where("posted_at", "is not", null).executeTakeFirst();
    if (!c || !readableLife(lifeFrom(c as never), c.shown, "member").length) throw new Refused("No such card.", "not-found");
    const ev = await emit({ name: "life.intro_asked", subjectType: "person", subjectId: input.personId, data: { from: actor.personId } });
    await notify(tx, { personId: input.personId, category: "messages", kind: "life.intro_asked", title: `${actor.personName ?? "A member"} would like to be introduced`, body: input.note || "They found you on Pantara Life.", quoted: !!input.note, href: `/life/${actor.personId}`, names: [actor.personName], eventId: ev.id });
    return did("Sent. They are told you asked; whether to reply is theirs.", { href: `/life/${input.personId}` });
  },
});
