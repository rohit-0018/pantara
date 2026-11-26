// Door kinds are data: DOORS holds each kind's words, asks, judge and who decides, and every screen and act reads it. The gauge and the door read the same number (SPEC §Societies L326, U1, U2).
import type { Kysely } from "kysely";
import type { DB } from "@/core/db/types";
import { Refused } from "@/core/errors";
import { planFor, biggerPlan } from "@/core/plans";
import { investorTier } from "@/core/trust";

export type DoorVerdict = { clears: boolean; says: string; wouldPass: string; auto: boolean; gauge?: { value: number; needs: number }; /** a runner removed this company (25 T-1) */ removed?: boolean; /** refused here, nothing changed since (SPEC L313) */ refused?: boolean };
export type Params = Record<string, unknown>;
type Judged = Omit<DoorVerdict, "auto">;
export type Ask = { key: string; label: string; type: "number" | "field"; min?: number; max?: number; default?: number; hint?: string };
export type Door = {
  word: string; choose: string; explains: string; setTo: string;
  /** how far the door mark's leaf stands open */ ajar: number;
  asks: Ask[];
  auto: boolean;
  /** members vote on the queue; the runners keep Admit/Refuse (QA W3-6) */ votes: boolean;
  spec?: (p: Params) => string;
  judge: (q: Kysely<DB>, companyId: string, societyId: string, p: Params) => Promise<Judged>;
};

export const DOORS: Record<string, Door> = {
  open: {
    word: "open to all", choose: "open", explains: "Anybody with a company walks in.", setTo: "open to all", ajar: 0.14, asks: [], auto: true, votes: false,
    async judge() { return { clears: true, says: "The door is open.", wouldPass: "" }; },
  },
  score_min: {
    word: "score bar", choose: "score bar", explains: "A company whose score clears the bar walks in; the page tells everybody else how far off they are.", setTo: "a score bar", ajar: 0.4, auto: true, votes: false,
    asks: [{ key: "min", label: "Score bar", type: "number", min: 0, max: 100, default: 50 }],
    spec: (p) => ` ≥ ${p.min}`,
    async judge(q, companyId, _s, p) {
      const needs = Number(p.min ?? 0);
      const c = await q.selectFrom("companies").select("score").where("id", "=", companyId).executeTakeFirstOrThrow();
      const clears = c.score >= needs;
      return { clears, gauge: { value: c.score, needs }, says: clears ? `Your score ${c.score} clears the bar of ${needs}.` : `Your score is ${c.score}; the door needs ${needs}.`, wouldPass: clears ? "" : `${needs - c.score} more points: confirmed deliveries and a fuller record move it.` };
    },
  },
  field: {
    word: "a field on the record", choose: "confirmed work in a field", explains: "A company with confirmed work in the field walks in.", setTo: "a field on the record", ajar: 0.4, auto: true, votes: false,
    asks: [{ key: "fieldId", label: "Field", type: "field" }],
    async judge(q, companyId, _s, p) {
      const fieldId = String(p.fieldId ?? "");
      const f = await q.selectFrom("fields").select("name").where("id", "=", fieldId).executeTakeFirst();
      // a door opens on counter-signed work, not on an operator-decided dispute (0024)
      const done = await q.selectFrom("jobs").select("id").where("holder_company_id", "=", companyId).where("field_id", "=", fieldId).where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false).executeTakeFirst();
      return { clears: !!done, says: done ? `You have delivered confirmed work in ${f?.name ?? fieldId}.` : `The door needs confirmed work in ${f?.name ?? fieldId}.`, wouldPass: done ? "" : `Deliver one job in ${f?.name ?? fieldId} and have it confirmed.` };
    },
  },
  invite: {
    word: "invitation", choose: "invitation", explains: "You or another runner invites a company by its handle; it then applies.", setTo: "invitation only", ajar: 0.86, asks: [], auto: false, votes: false,
    async judge(q, companyId, societyId) {
      const inv = await q.selectFrom("society_invites").select("id").where("society_id", "=", societyId).where("company_id", "=", companyId).where("state", "=", "sent").executeTakeFirst();
      return { clears: !!inv, says: inv ? "You are invited; the runners decide." : "This room is by invitation.", wouldPass: inv ? "" : "Ask a runner of the room for an invitation." };
    },
  },
  // investors only, by their plan's badge (Pantara-Capital-Tab.pdf "Societies for investors"): silver and gold, or gold only
  investors: {
    word: "investors", choose: "investors, Investor and Investor Pro", explains: "A company on the Investor or Investor Pro plan walks in.", setTo: "investors only", ajar: 0.5, asks: [], auto: true, votes: false,
    async judge(q, companyId) { const t = await investorTier(q, companyId); return { clears: !!t, says: t ? "You are on an investor plan." : "This room is for investors.", wouldPass: t ? "" : "Pass the investor check and take an investor plan on Capital." }; },
  },
  investors_pro: {
    word: "Investor Pro", choose: "Investor Pro only", explains: "A company on the Investor Pro plan walks in.", setTo: "Investor Pro only", ajar: 0.6, asks: [], auto: true, votes: false,
    async judge(q, companyId) { const t = await investorTier(q, companyId); return { clears: t === "investor_pro", says: t === "investor_pro" ? "You are on Investor Pro." : "This room is for Investor Pro members.", wouldPass: t === "investor_pro" ? "" : "Move to Investor Pro on Capital." }; },
  },
  vote: {
    word: "members vote", choose: "vote of members", explains: "Members vote; once enough vote for it, the company is in.", setTo: "a members' vote", ajar: 0.6, auto: false, votes: true,
    // a vote door left unset asks for one vote: a new room has one member, and more votes than members could never be reached (walkthrough 22 F, C-8)
    asks: [{ key: "threshold", label: "Votes needed", type: "number", min: 1, max: 50, default: 1, hint: "The room starts with one member, you: more votes than members cannot be reached until others join. Raise it from Running the room as it grows." }],
    spec: (p) => ` (${p.threshold} ${Number(p.threshold) === 1 ? "vote" : "votes"})`,
    async judge(_q, _c, _s, p) {
      const needs = Number(p.threshold ?? 1);
      return { clears: true, says: needs === 1 ? "Members vote; one vote in favour admits you." : `Members vote; ${needs} votes in favour admit you.`, wouldPass: "" };
    },
  },
};
export const DOOR_KINDS = Object.keys(DOORS) as [string, ...string[]];
export const DOOR_ASKS: Ask[] = [...new Map(Object.values(DOORS).flatMap((d) => d.asks).map((a) => [a.key, a])).values()];
export const votes = (kind: string) => !!DOORS[kind]?.votes;

// an ask with no default must be given, and a field must exist: no silent default field (Q14)
export async function doorParams(q: Kysely<DB>, d: { kind: string } & Record<string, unknown>): Promise<Params> {
  const door = DOORS[d.kind];
  if (!door) throw new Refused(`There is no "${d.kind}" door.`, "input");
  const out: Params = {};
  for (const a of door.asks) {
    const v = d[a.key] ?? a.default;
    if (v === undefined || v === "") throw new Refused(`This door needs ${a.type === "field" ? "a field: choose one" : `a ${a.label.toLowerCase()}`}.`, "input");
    if (a.type === "field" && !(await q.selectFrom("fields").select("id").where("id", "=", String(v)).executeTakeFirst())) throw new Refused("That field is not on Pantara; choose one from the list.", "input");
    out[a.key] = v;
  }
  return out;
}

/** A company a runner removed stays out until a runner lets it back in: an invitation (or a re-admit) is the only way past the door, whatever
 *  kind it is (SPEC §Societies L315; 25 T-1: an open or score door let a removed company straight back in). */
async function removedFrom(q: Kysely<DB>, companyId: string, societyId: string): Promise<DoorVerdict | null> {
  const seat = await q.selectFrom("society_members").select(["removed_at", "removed_reason"]).where("society_id", "=", societyId).where("company_id", "=", companyId).where("left_at", "is not", null).where("removed_at", "is not", null).executeTakeFirst();
  if (!seat) return null;
  const inv = await q.selectFrom("society_invites").select(["id", "readmit"]).where("society_id", "=", societyId).where("company_id", "=", companyId).where("state", "=", "sent").executeTakeFirst();
  if (inv?.readmit) return { clears: true, auto: true, says: "A runner let you back in.", wouldPass: "" }; // their yes puts them straight in (28 K-7)
  if (inv) return null; // a runner invited them back: the door judges them as anybody else
  const why = seat.removed_reason ? `: ${seat.removed_reason.replace(/[.!?\s]+$/, "")}` : "";
  return { clears: false, auto: false, removed: true, says: `A runner removed you from this room${why}.`, wouldPass: "Only a runner can let you back in: ask one of them for an invitation." };
}

// a refusal stands until something it was judged on changes: the door was set since, or a runner invited them again (SPEC L313; walkthrough 22 F, S-9)
export async function refusalStands(q: Kysely<DB>, societyId: string, companyId: string): Promise<{ reason: string | null } | null> {
  const last = await q.selectFrom("society_applications").select(["state", "reason", "decided_at"]).where("society_id", "=", societyId).where("company_id", "=", companyId).orderBy("created_at", "desc").executeTakeFirst();
  if (last?.state !== "refused") return null;
  const changed = await q.selectFrom("events").select("id").where("name", "=", "society.door_changed").where("subject_id", "=", societyId).where("at", ">", last.decided_at ?? new Date(0)).executeTakeFirst();
  const invited = await q.selectFrom("society_invites").select("id").where("society_id", "=", societyId).where("company_id", "=", companyId).where("state", "=", "sent").executeTakeFirst();
  return changed || invited ? null : { reason: last.reason };
}
export const AFTER_REFUSAL = "a runner invites you or the room changes its door";

export async function evaluateDoor(q: Kysely<DB>, kind: string, companyId: string, societyId: string, params: Params): Promise<DoorVerdict> {
  const out = await removedFrom(q, companyId, societyId);
  if (out) return out;
  const no = await refusalStands(q, societyId, companyId);
  if (no) return { clears: false, auto: false, refused: true, says: `The room refused you${no.reason ? `: ${no.reason.replace(/[.!?\s]+$/, "")}` : ""}.`, wouldPass: `You can apply again when ${AFTER_REFUSAL}.` };
  const d = DOORS[kind];
  if (!d) return { clears: false, auto: false, says: `Nobody has written an evaluator for a "${kind}" door.`, wouldPass: "An operator registers the evaluator; the door is saved." };
  return { ...(await d.judge(q, companyId, societyId, params)), auto: d.auto };
}

export type SeatsFull = { plan: string; max: number; n: number; bigger: string };
// seats held, joined or created, against the plan's limit (Plans p3 "Societies you belong to, joined or created")
export async function seatsFull(q: Kysely<DB>, companyId: string, lock = false): Promise<SeatsFull | null> {
  if (lock) await q.selectFrom("companies").select("id").where("id", "=", companyId).forNoKeyUpdate().execute(); // two admits at once count one after the other
  const [plan, held] = await Promise.all([planFor(q, companyId), q.selectFrom("society_members").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", companyId).where("left_at", "is", null).executeTakeFirstOrThrow()]);
  const n = Number(held.n);
  return n < plan.caps.rooms ? null : { plan: plan.name, max: plan.caps.rooms, n, bigger: await biggerPlan(q, "rooms", plan.caps.rooms) };
}
const societies = (n: number) => `${n} ${n === 1 ? "society" : "societies"}`;
export const seatsSay = (f: SeatsFull) => `${f.plan} lets a company belong to ${societies(f.max)}, joined or created, and you are in ${f.n}. Leave one, or move to ${f.bigger} on Plans.`;
export const seatsSayOf = (name: string, f: SeatsFull) => `${name} already belongs to ${societies(f.max)}, all its ${f.plan} plan allows. It can come in once it leaves one or moves to ${f.bigger}.`;
