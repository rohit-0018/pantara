/* ─── ROUND 28 · L2 · A SOCIETY, READ FROM STORAGE ──────────────────────────

   ⛔ **BEFORE THIS ROUND THE `societies` TABLE WAS `id` AND `label`.** *Route,
   bar, cap, hidden members, content wall, directory, curated: every one was a
   property of a fixture object,* **so no act could check a bar even if a join
   act existed.**

   ⚑ **THE FIXTURE IS STILL THE SEED AND THE TABLE IS THE TRUTH ON TOP OF IT**
   — `lib/db/members.ts`'s ruling, one table over. *`hydrateSocieties()` tops up
   `SOCIETIES` so the 60-odd call sites that read it synchronously keep working;
   a society a member CREATES resolves everywhere without one of them being
   edited.*

   ⛔ **AND THE BAR IS READ HERE RATHER THAN IN THE ACT.** *`joinSociety`'s guard
   is a `where` — but a bar has five parts and a `where` that computes a
   member's standing is a `where` with a subquery per part.* **So the bar is
   read, the answer is composed, and the ROSTER INSERT still carries the guards
   a `where` can hold: the cap, and not being in already.**                 */
import { sql } from "./pg";
import { overlay } from "./overlay";
import { SOCIETIES, MEMBERSHIPS } from "../seed";
import { NOW } from "../taxonomy";
import type { CapitalBand, DomainId, EntityKind, Society } from "../types";

type Row = {
  label: string; blurb: string | null; owner: string | null; created_at: string | null;
  route: string; min_delivered: number | null; min_standing: number | null;
  bar_capital: string | null; bar_domains: string | null; bar_kind: string | null;
  hide_members: boolean; content_wall: string; in_directory: boolean;
  cap: number | null; curated: boolean;
};

/** ⛔ WHICH SOCIETIES CAME OUT OF THE TABLE RATHER THAN THE FIXTURE. *A member
 *  reading "Pantara curated" wants to know which; a gate wants to know which
 *  rows it made.* */
export const FROM_TABLE = new Set<string>();

/** ⛔ A CAP OF NONE IS `null`, AND `null` IS HIS RULING. *"Some societies should
 *  not have a cap on members, there can be unlimited members."* */
export const NO_CAP = null;

async function load(): Promise<void> {
  const rows = await sql<Row>(
    `select s.label, s.blurb, m.label as owner, s.created_at::text as created_at, s.route,
            s.min_delivered, s.min_standing, s.bar_capital, s.bar_domains, s.bar_kind,
            s.hide_members, s.content_wall, s.in_directory, s.cap, s.curated
       from societies s left join members m on m.id = s.owner_id`);

  const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);
  for (const r of rows) {
    const bar = r.min_delivered === null && r.min_standing === null
      && !r.bar_capital && !r.bar_domains && !r.bar_kind
      ? null
      : {
          minDelivered: r.min_delivered ?? 0,
          minStanding: r.min_standing ?? 0,
          capital: list(r.bar_capital) as CapitalBand[],
          domains: list(r.bar_domains) as DomainId[],
          entityKind: r.bar_kind ? ([r.bar_kind] as EntityKind[]) : null,
        };
    const made: Society = {
      id: r.label, name: r.label, blurb: r.blurb ?? "",
      owner: r.owner ?? "", createdAt: Number(r.created_at ?? NOW),
      route: r.route as Society["route"], bar,
      hideMembers: !!r.hide_members, contentWall: r.content_wall as Society["contentWall"],
      inDirectory: !!r.in_directory,
      /* ⛔ `Society.cap` IS A NUMBER IN THE TYPE, SO "NO CAP" IS EXPRESSED AS
         `Infinity` AT THE BOUNDARY. *Changing the type would reach 60 call
         sites; `Infinity` compares correctly in every `<` this product
         already writes, and the DATABASE holds the honest `null`.* */
      cap: r.cap === null ? Number.POSITIVE_INFINITY : r.cap,
      house: !!r.curated,
    };
    const seeded = SOCIETIES.find((s) => s.id === r.label);
    if (seeded) {
      /* the fixture's name and blurb are prose the record wrote; the table's
         SHAPE is what this round moved. Keep the words, take the shape. */
      Object.assign(seeded, made, { name: seeded.name, blurb: seeded.blurb || made.blurb });
    } else {
      SOCIETIES.push(made);
      FROM_TABLE.add(r.label);
    }
  }

  /* ⛔ AND THE ROSTER, WHICH `MEMBERSHIPS` IS READ FROM IN 20-ODD PLACES. */
  const roster = await sql<{ society: string; handle: string; role: string; since: string }>(
    `select s.label as society, m.label as handle, sm.role, sm.since::text as since
       from society_members sm
       join societies s on s.id = sm.society_id
       join members m   on m.id = sm.member_id`);
  const have = new Set(MEMBERSHIPS.map((m) => `${m.society}/${m.handle}`));
  for (const r of roster) {
    const key = `${r.society}/${r.handle}`;
    if (have.has(key)) continue;
    MEMBERSHIPS.push({
      society: r.society, handle: r.handle,
      role: r.role as "member" | "admin" | "owner", since: Number(r.since),
    });
    have.add(key);
  }
}

const it = overlay("societies", load);
export const refreshSocieties = it.refresh;
export const hydrateSocieties = it.hydrate;
