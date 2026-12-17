// The act contract: every write goes through defineAct (design/03 §The act contract, GUIDELINES §2).
import { z } from "zod";
import { sql } from "kysely";
import { tx as runTx, type Tx } from "./db/client";
import { Refused, isRefused } from "./errors";
import { recordFault } from "./faults";
import { writeEvent, dispatchInTx, dispatchAfterCommit, type EventInput, type Emitted } from "./events";
import { within, type Gate } from "./rate";
import { stateReason } from "./authz";
import { viewer as currentViewer, type Actor } from "./session";
import { log } from "./log";
import { db } from "./db/client";
import { uuidv7 } from "./ids";
import { deliverQueued } from "./ports/mailer";
import { takeOp, formCompany } from "./op";
import { cleanText } from "./text";
import { termsNow, forgetTerms } from "./terms";
import { DEFAULT_FMT } from "./when";

export type Did<S = unknown> = { ok: true; says: string; href?: string; shows?: S };
/** `field`: the form field the refusal is about ("price", "criteria.1"), so the form can mark and focus it (25 X-4). */
export type Didnt = { ok: false; refused: true; says: string; code: string; href?: string; field?: string };
export type Outcome<S = unknown> = Did<S> | Didnt;

export type Requires = "none" | "session" | "verified" | "company" | "operator";

export type ActContext<I> = {
  input: I;
  actor: Actor;              // for requires: "none" this is a guest actor with empty ids
  tx: Tx;
  emit: (e: EventInput) => Promise<Emitted>;
  requestId: string;
};

export type ActDef<I, S> = {
  name: string;
  input: z.ZodType<I, z.ZodTypeDef, unknown>;
  requires: Requires;
  rate?: { gate: Gate; subject?: (input: I, actor: Actor) => string | null };
  /** Slow work on the input that needs no DB (decoding an image), done after the gates and before the transaction opens, so it never holds
   *  a pooled connection (28 K-2). May throw Refused. */
  prepare?: (input: I, actor: Actor) => Promise<I>;
  run: (ctx: ActContext<I>) => Promise<Did<S>>;
};

export type Act<I, S> = ((raw: unknown, opts?: CallOpts) => Promise<Outcome<S>>) & { actName: string; requires: Requires; /** the input schema, read by the agent's tool catalogue (design/29) */ input: z.ZodType<I, z.ZodTypeDef, unknown> };

export type CallOpts = { actor?: Actor | null; requestId?: string; opId?: string | null };

export const GUEST: Actor = {
  personId: "", email: "", personName: null, verified: false, operator: false, sessionId: "",
  companyId: null, companyHandle: null, companyName: null, companyState: null, companyStateReason: null, role: null,
  settings: { ...DEFAULT_FMT, currency: "GBP" }, termsAcceptedVersionId: null,
};

export function did<S>(says: string, extra: { href?: string; shows?: S } = {}): Did<S> {
  return { ok: true, says, ...extra };
}

/** Postgres text cannot hold a NUL byte; one pasted into a field threw instead of saving (fault PT-K6YUZM, 2026-10-16). It carries no
 *  meaning in any field, so it is dropped from every string before an act reads its input. The rest of `cleanText` runs there too: NFC,
 *  no bidi overrides, zero-width or control characters, combining marks capped (25 I-3). Secrets are left byte for byte (a password set
 *  before this must still match), and NUL alone is dropped from them. */
const SECRET_KEYS = new Set(["password", "current", "next", "token", "ticket", "recoveryCode", "code", "secret", "memberInviteToken", "inviteCode"]);
function noNul(v: unknown, key?: string): unknown {
  if (typeof v === "string") return key && SECRET_KEYS.has(key) ? (v.includes("\u0000") ? v.replaceAll("\u0000", "") : v) : cleanText(v);
  if (Array.isArray(v)) return v.map((x) => noNul(x));
  if (v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, noNul(x, k)]));
  return v;
}

const registry = new Map<string, Act<unknown, unknown>>();
/** An act by its name, once the module that defines it is loaded: the undo in Pantara AI's log runs the act its row names (core/agent/ai-log). */
export const actNamed = (name: string): Act<unknown, unknown> | null => registry.get(name) ?? null;

export function defineAct<I, S = unknown>(def: ActDef<I, S>): Act<I, S> {
  const act = (async (raw: unknown, opts: CallOpts = {}): Promise<Outcome<S>> => {
    const requestId = opts.requestId ?? uuidv7();
    const started = Date.now();
    // 1. input
    const parsed = def.input.safeParse(noNul(raw));
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      const field = first ? fieldOf(first.path) : null;
      return { ok: false, refused: true, says: first ? (/[.!?]$/.test(first.message) ? first.message : plainIssue(first.path, first.message)) : "That input is not right.", code: "input", ...(field ? { field } : {}) };
    }
    const input = parsed.data;
    // 2. actor
    const actor = opts.actor === undefined ? await currentViewer() : opts.actor;
    const gate = requireActor(def.requires, actor, def.name) ?? await requireTerms(def.requires, actor);
    if (gate) return gate;
    const moved = await companyChanged(def.requires, actor);
    if (moved) return moved;
    const who = actor ?? GUEST;
    // 3. rate
    if (def.rate) {
      const subject = def.rate.subject ? def.rate.subject(input, who) : who.personId || "guest";
      if (subject !== null) { // a gate keyed on something unknown (no trusted client address) does not apply
        const v = await within(def.rate.gate, subject);
        if (!v.ok) return { ok: false, refused: true, says: v.says, code: "rate-limited" };
      }
    }
    // 4. idempotency: the caller's op id, or the one the submitting form sent (24 L-18)
    const opId = (opts.opId !== undefined ? opts.opId : takeOp()) ?? null;
    if (opId && who.personId) {
      const prior = await replayOf<S>(who.personId, opId);
      if (prior) return prior;
    }
    // 5. transaction
    const emitted: Emitted[] = [];
    try {
      const ready = def.prepare ? await def.prepare(input, who) : input;
      const result = await runTx(async (t) => {
        const emit = async (e: EventInput) => {
          const ev = await writeEvent(t, actor, e, requestId, emitted.length === 0 ? opId : null);
          emitted.push(ev);
          await dispatchInTx(ev, t);
          return ev;
        };
        const out = await def.run({ input: ready, actor: who, tx: t, emit, requestId });
        if (opId && emitted[0]) {
          await t.updateTable("events").set({ data: JSON.stringify({ ...(emitted[0].data ?? {}), _result: kept(out) }) }).where("id", "=", emitted[0].id).execute();
        }
        return out;
      });
      for (const ev of emitted) await dispatchAfterCommit(ev);
      void deliverQueued().catch((e) => log.error({ err: String(e) }, "mail delivery after act failed"));
      log.info({ act: def.name, requestId, person: who.personId || undefined, company: who.companyId ?? undefined, ms: Date.now() - started, outcome: "did" }, "act");
      return result;
    } catch (e) {
      // the same op sent twice at once: the second insert hits events_op_idx once the first commits, and gets the first one's outcome
      if (opId && who.personId && (e as { code?: string; constraint?: string })?.code === "23505" && (e as { constraint?: string }).constraint === "events_op_idx") {
        const prior = await replayOf<S>(who.personId, opId);
        if (prior) return prior;
      }
      if (isRefused(e)) {
        if (e.afterRollback) await e.afterRollback().catch((err) => log.error({ act: def.name, requestId, err: String(err) }, "refusal follow-up failed"));
        log.info({ act: def.name, requestId, ms: Date.now() - started, outcome: "refused", code: e.code }, "act");
        return { ok: false, refused: true, says: e.why, code: e.code, ...(e.href ? { href: e.href } : {}), ...(e.field ? { field: e.field } : {}) };
      }
      const code = await recordFault({ route: `act:${def.name}`, message: e instanceof Error ? e.message : String(e), stack: e instanceof Error ? (e.stack ?? null) : null, requestId, personId: who.personId || null });
      return { ok: false, refused: true, says: `Something failed on Pantara's side. Quote ${code} if you write to support.`, code };
    }
  }) as Act<I, S>;
  act.actName = def.name;
  act.requires = def.requires;
  act.input = def.input;
  registry.set(def.name, act as Act<unknown, unknown>);
  return act;
}

// never kept in the event log for a replay: what is shown once (a second-factor secret, recovery codes, a session or credential token)
const SECRET_SHOWS = new Set(["secret", "recoveryCodes", "sessionToken", "token", "qr"]);
function kept<S>(out: Did<S>): Did<S> {
  if (!out.shows || typeof out.shows !== "object") return out;
  return { ...out, shows: Object.fromEntries(Object.entries(out.shows as Record<string, unknown>).filter(([k]) => !SECRET_SHOWS.has(k))) as S };
}

async function replayOf<S>(personId: string, opId: string): Promise<Outcome<S> | null> {
  const prior = await db().selectFrom("events").select(["data"]).where("actor_person_id", "=", personId).where("op_id", "=", opId).executeTakeFirst();
  if (!prior) return null;
  return (prior.data as { _result?: Outcome<S> })?._result ?? { ok: false, refused: true, says: "That was already done.", code: "duplicate" };
}

const publishedAt = new Map<string, Date>(); // a version's publication time never changes once written
/** The newest material terms version and when it was published, or null: the one terms cache (core/terms, 26 Q-14). */
export async function currentMaterialTerms(): Promise<{ id: string; at: Date } | null> {
  return (await termsNow()).material;
}
/** Forget the cached terms so the next read is fresh (accepting terms; a test that publishes a version). */
export function forgetTermsCache() { forgetTerms(); publishedAt.clear(); }

/** A material change to the terms must be accepted before acting again; reading is never blocked (SPEC §Terms · 3, U2).
 *  Accepting any version published at or after the material one counts: a later wording change does not un-accept it. */
async function requireTerms(requires: Requires, actor: Actor | null): Promise<Didnt | null> {
  if (!actor || requires === "none" || requires === "session" || requires === "operator") return null;
  const current = await currentMaterialTerms();
  if (!current) return null;
  if (actor.termsAcceptedVersionId === current.id) return null;
  if (actor.termsAcceptedVersionId) {
    let at = publishedAt.get(actor.termsAcceptedVersionId);
    if (!at) { const v = await db().selectFrom("terms_versions").select("published_at").where("id", "=", actor.termsAcceptedVersionId).executeTakeFirst(); if (v) { at = v.published_at; publishedAt.set(actor.termsAcceptedVersionId, at); } }
    if (at && at >= current.at) return null;
  }
  return { ok: false, refused: true, says: "The terms changed in a way that matters. Read and accept the new version before acting again.", code: "terms", href: "/promises" };
}

function requireActor(requires: Requires, actor: Actor | null, name = "this"): Didnt | null {
  if (requires === "none") return null;
  if (!actor) return { ok: false, refused: true, says: "Sign in to do this.", code: "nobody", href: "/enter" };
  if (requires === "session") return null;
  if (requires === "operator") return actor.operator ? null : { ok: false, refused: true, says: "Not found.", code: "not-found" };
  if (!actor.verified) return { ok: false, refused: true, says: `Confirm your email address before acting (${name.replace(/^[a-z]+\./, "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase()} waits for it). A code is in your inbox.`, code: "unverified", href: "/verify" };
  if (requires === "company" && !actor.companyId) return { ok: false, refused: true, says: "Pick a company first.", code: "no-company", href: "/settings" };
  if (requires === "company" && (actor.companyState === "suspended" || actor.companyState === "removed")) {
    return { ok: false, refused: true, says: `${actor.companyName ?? "This company"} is ${actor.companyState}: ${stateReason(actor)}. Reach support to appeal.`, code: "company-" + actor.companyState, href: "/help" };
  }
  if (requires === "company" && actor.companyState === "closed") return { ok: false, refused: true, says: `${actor.companyName ?? "This company"} is closed; nothing can be done as it any more.`, code: "company-closed", href: "/settings" };
  return null;
}

/** A form drawn for one company and sent once the session acts as another (a switch in another tab, a notice opened for another company,
 *  a removal that moved the device on) is refused in words, never done as the other one (27 P-1, P-2). Only acts that can write for a
 *  company are held to it; a form drawn with no company sends nothing and is never checked. */
async function companyChanged(requires: Requires, actor: Actor | null): Promise<Didnt | null> {
  if (!actor || (requires !== "company" && requires !== "verified")) return null;
  const as = formCompany();
  if (!as || as === actor.companyId) return null;
  // `__as` is any id the caller typed: the company is named only to a person who holds, or held, a seat on it; to anybody else it is
  // "another company", so this refusal never turns an id into a name (28 K-4)
  const was = await db().selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id")
    .select(["c.name", sql<boolean>`bool_or(m.removed_at is null)`.as("seat")]).where("m.company_id", "=", as).where("m.person_id", "=", actor.personId).groupBy("c.name").executeTakeFirst();
  const a = was?.name ?? "another company", b = actor.companyId ? actor.companyName ?? "another company" : null;
  const go = `Reload the page to continue${b ? ` as ${b}` : ""}`;
  const says = was && !was.seat
    ? `You are no longer on ${a}; this device ${b ? `acts as ${b}` : "acts as no company"} now. ${go}.`
    : `This page was opened for ${a}; ${b ? `you are now acting as ${b}` : "this device acts as no company now"}. ${go}, or switch back.`;
  return { ok: false, refused: true, says, code: "company-changed" };
}

export { Refused };

/** The form field a schema issue is about: its top-level key, with the position when it is one of several sharing a name
 *  ("criteria.1"); a nested object key (body.title on a draft) is named by its last key, the name the form gives it (25 X-4). */
export function fieldOf(path: PropertyKey[]): string | null {
  const parts = path.map(String);
  if (!parts.length) return null;
  if (/^\d+$/.test(parts[1] ?? "")) return `${parts[0]}.${parts[1]}`;
  return parts.filter((x) => !/^\d+$/.test(x)).pop() ?? null;
}

// A schema message nobody wrote for people ("fieldId: String must contain at least 2 character(s)") said in words: the field by the
// name its form gives it, the rule in a sentence (walkthrough 2026-10-17). A message written by hand ends with a stop and passes as it is.
const NAMES: Record<string, string> = { url: "Link", companyName: "Name", fieldId: "Field", jobTypeCode: "Job type", companyId: "Company", jobId: "Job", holdId: "Hold", upfrontPct: "Up front, %", toCompanyId: "Their handle" };
export function plainIssue(path: PropertyKey[], message: string): string {
  const parts = path.map(String);
  const crit = parts[0] === "criteria" && /^\d+$/.test(parts[1] ?? "") ? `Criterion ${Number(parts[1]) + 1}` : null;
  const last = parts.filter((x) => !/^\d+$/.test(x)).pop() ?? "";
  const name = crit ?? NAMES[last] ?? (last ? last.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase()) : "That");
  const min = /at least (\d+) character/.exec(message);
  const rule = min ? (Number(min[1]) <= 2 ? "is needed" : `needs at least ${min[1]} characters`)
    : /^Required$/i.test(message) ? "is needed"
    : /at most (\d+) character/.test(message) ? `is too long (at most ${/at most (\d+)/.exec(message)![1]} characters)`
    : /Invalid enum|Invalid option/i.test(message) ? "is not one of the choices"
    : /Expected number|nan/i.test(message) ? "must be a number"
    : /Invalid date/i.test(message) ? "is not a date"
    : /Invalid literal value, expected "(.*)"/i.test(message) ? `must be typed exactly as "${/expected "(.*)"/.exec(message)![1]}"`
    : /Invalid url/i.test(message) ? "is not a web address"
    : /Invalid email/i.test(message) ? "is not an email address"
    : message.charAt(0).toLowerCase() + message.slice(1);
  return `${name} ${rule}.`;
}
