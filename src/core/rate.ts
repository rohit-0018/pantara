// DB-backed rate limits that fail closed (design/07 §Rate limits).
import { sql } from "kysely";
import { db, tx } from "./db/client";
import { sha256 } from "./secret";
import { log } from "./log";

export type Window = [count: number, per: "1m" | "15m" | "1h" | "1d" | "30d"];

const MS: Record<Window[1], number> = { "1m": 60_000, "15m": 900_000, "1h": 3_600_000, "1d": 86_400_000, "30d": 30 * 86_400_000 };

export const LIMITS = {
  "signin.email": [10, "15m"],
  "signin.ip": [60, "15m"],
  "join.ip": [5, "1h"],
  "code.person": [20, "1h"],
  "signin.second": [10, "15m"],
  // connecting a provider account to one's own: a person does it a handful of times in a life, so ten an hour stops only a loop
  "login.connect": [10, "1h"],
  // a mail a member sends from the Studio's draft card through their own Gmail: a busy hour is a few; the cap stops a loop
  "connectors.send": [30, "1h"],
  "connectors.link": [10, "1h"],
  "connectors.read": [300, "1h"],
  "connectors.save": [60, "1h"],
  "faults.report": [20, "1h"],
  // the Studio's code runs, per company: a busy day is a few dozen; the cap stops a loop spending E2B time (design/31 rule 5)
  "studio.code": [300, "1d"],
  // the code workspace's commands, per company (design/31 G11): building an app is a few hundred commands on a long day
  "studio.workspace": [600, "1d"],
  // a member's own saves of a document piece's text, per company (owner 2026-12-05)
  "studio.editPiece": [120, "1h"],
  // page and click beacons (design/41): a busy hour of clicking about is a few hundred; past that a loop or a script
  "activity.beacon": [600, "1h"],
  "reset.email": [3, "1h"],
  "jobs.post": [30, "1h"],
  // other AI tools, per key (Part 5 item 75): every request, and work sent; a tool checking a job every few seconds still fits
  "api.request": [600, "1h"],
  "api.send": [60, "1h"],
  "api.keys": [20, "1d"],
  "messages.send.hour": [120, "1h"],
  "messages.send.minute": [10, "1m"],
  "feed.post": [20, "1h"],
  "crm.import": [20, "1h"], // a contacts import reads up to 2,000 people (design/42)
  "crm.draft": [60, "1h"], // a drafted message calls the model (design/42 C7)
  "invites": [50, "1d"],
  "vouches.confirm": [30, "1h"], // confirmations have no limit (Checklist 86): this only slows a script, never a person
  "vouches.recommend": [20, "30d"],
  "vouches.ask": [30, "30d"],
  "assistant.ask": [60, "1h"],
  "projects.fillBrief": [20, "1h"],
  "support.ticket": [5, "1d"],
  // each its own budget: five reports must never use up the day's appeal against one's own suspension (24 L-17)
  "reports": [5, "1d"],
  "appeals": [5, "1d"],
  // website checks per company: twenty a day, as testing and a busy day of fixes need (owner 2026-12-12; five stopped a tester by midday)
  "seo.scan": [20, "1d"],
  // network scans per company: each reads the directory and the market once, so a day of trying it out never runs out
  "network.scan": [20, "1d"],
  "verification.start": [10, "1d"],
  "studio.decompose": [30, "1h"],
  // a quote is free and only read: the Review sheet quotes every Pantara AI job at once, so it has a budget of its own
  "studio.quote": [100, "1h"],
  // each try asks the provider from our address: enough to fix a typo, no use for testing a list of leaked keys
  "companies.setModelKey": [10, "1h"],
  // a document, logo or photo is decoded and stored for good: 20 an hour a person is plenty for a record and stops a loop (28 K-2)
  "files.upload": [20, "1h"],
  // wrong passwords on one "this wasn't me" link, on top of the five that spend it (28 K-1)
  "undo.email": [10, "1h"],
  // the live handle check runs as somebody types: generous for a person, and still no use for listing every handle in a hurry
  "handle.check": [120, "15m"],
  // the Studio's typeahead runs as somebody types (design/29): a lookup a keystroke, still a ceiling on listing what it finds
  "agent.suggest": [600, "15m"],
  // dictation goes to the speech service a phrase at a time (a pause or twelve seconds): 120 an hour is a long session and stops a loop
  "agent.transcribe": [120, "1h"],
  // a Confirm or a Not now on one of the agent's cards: each press runs its act's own gate as well
  "agent.decide": [120, "15m"],
  // the sidebar search runs as somebody types (debounced): a ceiling on listing what it finds
  "agent.search": [120, "1m"],
  // a price or title typed on a brick: each save writes the plan and a turn in the conversation
  "agent.editBrick": [120, "15m"],
  // the testnet faucet gives test money to anyone signed out: one claim a day per wallet, three per network address (ADR-016)
  "faucet.address": [1, "1d"],
  "faucet.ip": [3, "1d"],
} as const satisfies Record<string, Window>;

export type Gate = keyof typeof LIMITS;

export type Verdict = { ok: true } | { ok: false; after: Date; says: string };

function sayAfter(after: Date): string {
  const mins = Math.max(1, Math.ceil((after.getTime() - Date.now()) / 60_000));
  return mins >= 120 ? `Too many attempts. Try again in ${Math.ceil(mins / 60)} hours.` : `Too many attempts. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`;
}

/** When a full window frees a slot: with n ≥ count attempts in it, the (n − count + 1)th oldest has to age out, not the oldest (24 L-16). */
function refusal(rows: { at: Date | string }[], count: number, per: Window[1]): Verdict {
  const after = new Date(new Date(rows[rows.length - count]!.at).getTime() + MS[per]);
  return { ok: false, after, says: sayAfter(after) };
}

/** Counts attempts in the window and records this one, atomically per gate and subject: N requests at once cannot all take the last slot
 *  (24 L-16). On a DB failure, refuses. */
export async function within(gate: Gate, subject: string): Promise<Verdict> {
  const [count, per] = LIMITS[gate];
  const since = new Date(Date.now() - MS[per]);
  const h = sha256(`${gate}:${subject.toLowerCase()}`);
  try {
    return await tx(async (t) => {
      await sql`select pg_advisory_xact_lock(hashtext(${`rate:${gate}:${h}`}))`.execute(t);
      const rows = await t.selectFrom("rate_attempts").select(["at"])
        .where("gate", "=", gate).where("subject_hash", "=", h).where("at", ">", since)
        .orderBy("at", "asc").execute();
      if (rows.length >= count) return refusal(rows, count, per);
      await t.insertInto("rate_attempts").values({ gate, subject_hash: h }).execute();
      return { ok: true } as const;
    });
  } catch {
    const after = new Date(Date.now() + 60_000);
    return { ok: false, after, says: "Try again in a minute." };
  }
}

/** nightly: forget attempts older than the longest window */
export async function sweepAttempts() {
  await sql`delete from rate_attempts where at < now() - interval '31 days'`.execute(db());
}

/** The verdict without recording an attempt: for gates that count failures only (the caller records the miss with `record`). */
export async function peek(gate: Gate, subject: string): Promise<Verdict> {
  const [count, per] = LIMITS[gate];
  const since = new Date(Date.now() - MS[per]);
  const h = sha256(`${gate}:${subject.toLowerCase()}`);
  try {
    const rows = await db().selectFrom("rate_attempts").select(["at"]).where("gate", "=", gate).where("subject_hash", "=", h).where("at", ">", since).orderBy("at", "asc").execute();
    if (rows.length >= count) return refusal(rows, count, per);
    return { ok: true };
  } catch { const after = new Date(Date.now() + 60_000); return { ok: false, after, says: "Try again in a minute." }; }
}

/** Records one attempt against a gate, for a miss the act is about to refuse. */
export async function record(gate: Gate, subject: string): Promise<void> {
  // a miss that cannot be counted is said in the log, not swallowed (26 Q-31); the refusal itself still stands
  await db().insertInto("rate_attempts").values({ gate, subject_hash: sha256(`${gate}:${subject.toLowerCase()}`) }).execute().catch((err: unknown) => log.error({ gate, err: String(err) }, "rate attempt not recorded"));
}
