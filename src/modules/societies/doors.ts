// Door kinds are data; evaluators are code registered by name. The gauge and the door read the same number (SPEC §Societies · 4, U1, U2).
import type { Kysely } from "kysely";
import type { DB } from "@/core/db/types";

export type DoorVerdict = { clears: boolean; says: string; wouldPass: string; auto: boolean; gauge?: { value: number; needs: number }; /** a runner removed this company (25 T-1) */ removed?: boolean };
export type Params = Record<string, unknown>;
type Evaluator = (q: Kysely<DB>, companyId: string, societyId: string, params: Params) => Promise<DoorVerdict>;

const evaluators: Record<string, Evaluator> = {
  async open() { return { clears: true, auto: true, says: "The door is open.", wouldPass: "" }; },
  async score_min(q, companyId, _s, p) {
    const needs = Number(p.min ?? 0);
    const c = await q.selectFrom("companies").select("score").where("id", "=", companyId).executeTakeFirstOrThrow();
    const clears = c.score >= needs;
    return { clears, auto: true, gauge: { value: c.score, needs }, says: clears ? `Your score ${c.score} clears the bar of ${needs}.` : `Your score is ${c.score}; the door needs ${needs}.`, wouldPass: clears ? "" : `${needs - c.score} more points: confirmed deliveries and a fuller record move it.` };
  },
  async field(q, companyId, _s, p) {
    const fieldId = String(p.fieldId ?? "");
    const f = await q.selectFrom("fields").select("name").where("id", "=", fieldId).executeTakeFirst();
    // a door opens on counter-signed work, not on an operator-decided dispute (0024)
    const done = await q.selectFrom("jobs").select("id").where("holder_company_id", "=", companyId).where("field_id", "=", fieldId).where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false).executeTakeFirst();
    return { clears: !!done, auto: true, says: done ? `You have delivered confirmed work in ${f?.name ?? fieldId}.` : `The door needs confirmed work in ${f?.name ?? fieldId}.`, wouldPass: done ? "" : `Deliver one job in ${f?.name ?? fieldId} and have it confirmed.` };
  },
  async invite(q, companyId, societyId) {
    const inv = await q.selectFrom("society_invites").select("id").where("society_id", "=", societyId).where("company_id", "=", companyId).where("state", "=", "sent").executeTakeFirst();
    return { clears: !!inv, auto: false, says: inv ? "You are invited; the runners decide." : "This room is by invitation.", wouldPass: inv ? "" : "Ask a runner of the room for an invitation." };
  },
  async vote(_q, _c, _s, p) {
    const needs = Number(p.threshold ?? 1);
    return { clears: true, auto: false, says: needs === 1 ? "Members vote; one vote in favour admits you." : `Members vote; ${needs} votes in favour admit you.`, wouldPass: "" };
  },
};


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

export async function evaluateDoor(q: Kysely<DB>, kind: string, companyId: string, societyId: string, params: Params): Promise<DoorVerdict> {
  const out = await removedFrom(q, companyId, societyId);
  if (out) return out;
  const e = evaluators[kind];
  if (!e) return { clears: false, auto: false, says: `Nobody has written an evaluator for a "${kind}" door.`, wouldPass: "An operator registers the evaluator; the door is saved." };
  return e(q, companyId, societyId, params);
}
