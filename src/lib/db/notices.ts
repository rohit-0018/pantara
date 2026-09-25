/* ─── ROUND 28 · L5 · WHAT ACTUALLY HAPPENED TO YOU ─────────────────────────

   ⛔ **HIS WORDS:** *"a bell… tells you all things, someone liked your wire post
   or you got a message in inbox or recommedations like join a society, etc…
   click on them and it takes you to the respective lcoation."*

   > # ⛔ **THE LAW THIS IS SHAPED AROUND, AND IT IS THE PRODUCT'S WHOLE MOAT:**
   > *"The moment a notification exists to bring someone back rather than because
   > something happened, the record it is attached to becomes suspect. Every
   > notice names the row with an id that caused it · what it changed for THIS
   > member · and then stops."*
   > **ONE QUESTION: if nobody opened the product for a week, would this still
   > have happened, at this moment, in this order?** *A notice that cannot name
   > its causing row is REFUSED.*

   ⛔ **SO THERE IS NO `notices` TABLE AND NOTHING WRITES A NOTICE.** *A table of
   notices is a table somebody can insert into for a reason that is not a row —
   "we miss you", "5 people viewed your profile", "your standing could be
   higher". **The only defence that holds is that there is nowhere to put one.***
   **Every notice here is DERIVED, in one query each, from the row that caused
   it. The only thing stored is which of them this member has read.**

   ⚑ **AND THE THIRD SOURCE'S CAUSE IS RULED, BECAUSE IT NEARLY BROKE THE LAW.**
   *"You now clear a society's bar" is a COMPARISON, not a row.* **The causing
   row is the STANDING EVENT that took you over it; the society is the
   DESTINATION.** *So: no standing event, no notice — a member who always
   cleared the bar is never told, and that is the law working rather than a gap.*

   ⛔ **AND A LIKE WITH NO `at` PRODUCES NOTHING.** *`0024_notices.sql` added the
   column; the 1,086 generated pairs keep their `null`, because a generated like
   has no moment and inventing one is exactly the invented notice this law
   exists to stop.*                                                          */
import { sql } from "./pg";
import { SOCIETIES, MEMBER_BY_HANDLE } from "../seed";
import { firstFail } from "../bar";
import { trustOf, deliveryPoints } from "../trust";

/* ⛔ ROUND 33 · R-TELL · TWO KINDS THE ISSUER'S SIDE NEEDED. *`delivered` and
   `handed-back`, and they are DISTINCT because they are different events with
   different next acts — one asks the issuer to tick, the other asks them to
   decide what happens to a job nobody is holding.* ⚑ **Named so no two sources
   can mint the same string in `notice_read`'s shared text key** (`0024`: the
   causes live on different tables, so there is no foreign key to catch a
   collision). */
export type NoticeKind = "like" | "message" | "bar" | "standing" | "delivered" | "handed-back" | "waiting" | "moved";

export interface Notice {
  /** ⛔ DERIVED FROM THE CAUSING ROW, AND IT IS THE STORAGE KEY TOO. *A notice
   *  that cannot name its cause cannot be given an id, so it cannot exist.* */
  id: string;
  kind: NoticeKind;
  at: number;
  /** the sentence, naming what happened and to what. Never an adjective. */
  says: string;
  /** ⛔ THE THING ITSELF, NOT A LIST OF THINGS. The row's own end. */
  href: string;
  /** whose identity square sits on the row, when a person caused it */
  who?: string;
  read: boolean;
}


/* ─── ⛔ THE LAW, ENFORCED BY CONSTRUCTION RATHER THAN BY A FILTER ──────────

   > **The row: "a notice that cannot name its causing row is REFUSED."**

   *A filter at the end of the pipeline is a filter somebody can forget to
   apply, and `ROUND-15` found eleven rules in the record that nothing read.*
   ⛔ **So there is no other way to make an id: every notice below is built
   here, and an empty part THROWS.** *An orphan notice is not dropped — it is
   unconstructible, which is the only version of this rule that cannot rot.*

   ⚑ *Driven by `npm run real --selftest`, which calls it with an empty part and
   requires the throw.* */
export function causedBy(kind: NoticeKind, ...parts: (string | number | null | undefined)[]): string {
  const said = parts.map((p) => (p === null || p === undefined ? "" : String(p).trim()));
  const bad = said.findIndex((p) => p === "");
  if (bad !== -1) {
    throw new Error(
      `[pantara] a ${kind} notice named no causing row at part ${bad + 1} of ${said.length}. `
      + "Every notice names the row that caused it; there is no other kind.");
  }
  return [kind, ...said].join(":");
}

/* one window. A bell is about what happened lately and not about the archive —
   and an unbounded list in a 380px panel is a scroll, which is what `BRIEF-19`
   §① called a hero control that was a scroll. */
const HOW_MANY = 12;

/** ⛔ EVERY NOTICE FOR ONE MEMBER, DERIVED, NEWEST FIRST. *Never cached: the
 *  four sources are four tables and the whole point is that it is current.* */
export async function noticesFor(handle: string): Promise<Notice[]> {
  const me = (await sql<{ id: string }>(
    `select id::text as id from members where label = $1::text`, [handle]).catch(() => []))[0];
  if (!me) return [];

  const out: Notice[] = [];

  /* ── ① somebody liked a post of yours ───────────────────────────────────
     ⛔ `l.at is not null` IS THE LAW, NOT AN OPTIMISATION. See the header. */
  const likes = await sql<{ post: string; who: string; at: string }>(
    `select p.label as post, m.label as who, l.at::text as at
       from post_likes l
       join posts p   on p.id = l.post_id
       join members m on m.id = l.member_id
      where p.author = $1::uuid and l.member_id <> $1::uuid and l.at is not null
      order by l.at desc limit $2::int`, [me.id, HOW_MANY]).catch(() => []);
  for (const l of likes) {
    out.push({
      id: causedBy("like", l.post, l.who), kind: "like", at: Number(l.at),
      says: `@${l.who} liked your post`,
      href: `/wire#${l.post}`, who: l.who, read: false,
    });
  }

  /* ── ② a message in a room you are in ───────────────────────────────────
     ⚑ THE GUARD IS THE JOIN ON `room_members`, which is the same guard
     `sayToRoom` writes through — a bell that could see a room you are not in
     would be a read leak wearing a feature's clothes. */
  const msgs = await sql<{ id: string; room: string; who: string; at: string; body: string }>(
    `select g.id::text as id, r.label as room, m.label as who, g.at::text as at, g.body
       from messages g
       join rooms r        on r.id = g.room_id
       join members m      on m.id = g.author
       join room_members x on x.room_id = g.room_id and x.member_id = $1::uuid
      where g.author <> $1::uuid
      order by g.at desc limit $2::int`, [me.id, HOW_MANY]).catch(() => []);
  for (const g of msgs) {
    out.push({
      id: causedBy("message", g.id), kind: "message", at: Number(g.at),
      /* the body is NOT quoted here. A room message is scoped, and a panel that
         is open on a shared screen is not the room. The sentence says a message
         arrived and where; reading it is one press away, inside the room. */
      says: `@${g.who} wrote in ${g.room}`,
      href: `/inbox?room=${encodeURIComponent(g.room)}`, who: g.who, read: false,
    });
  }

  /* ── ③ your standing moved ──────────────────────────────────────────────
     the causing row IS the standing event, which is the cleanest of the four. */
  /* ⛔ ROUND 33 · R-NOTICE-WHO · THE JOB'S STATE COMES WITH THE EVENT, AND IT
     IS THE ONLY THING THAT TELLS THE TWO FAILURES APART.
     > # ⛔ **ONE SENTENCE SERVED TWO EVENTS AND WAS WRONG IN BOTH DIRECTIONS.**
     > *`returnJob` and `disputeJob` write the identical `kind='failure'` row
     > shape with different meanings, and this branch was the `else` of
     > `kind === "completion"` — so it caught **every** non-completion kind,
     > present and future, with one verb.*
     > · **a hand-back** told the HOLDER *"was handed back by @the-issuer"* —
     >   the holder did it, so the actor was wrong;
     > · **a dispute** told the holder the same sentence — the reader and actor
     >   were right and **the event was wrong. Nobody handed anything back.**
     ⚑ **`handle_id` is whose STANDING moved and that is untouched** — the trust
     score counts what it always counted; what changes is only what the member is
     told about their own row. */
  const evs = await sql<{ id: string; job: string; kind: string; counterparty: string; at: string; weight: string; state: string | null }>(
    `select e.id::text as id, e.job, e.kind, e.counterparty, e.at::text as at,
            e.weight::text as weight, j.state
       from standing_events e
  left join jobs j on j.label = e.job
      where e.handle_id = $1::uuid
      order by e.at desc limit $2::int`, [me.id, HOW_MANY]).catch(() => []);
  for (const e of evs) {
    /* ⛔ AND IT IS AN EXPLICIT THREE-WAY, NOT AN `else`. *An `else` is what made
       one sentence serve two events; a kind this file has never seen should
       read as itself rather than as a hand-back.* */
    const says = e.kind === "completion"
      ? `@${e.counterparty} ticked ${e.job} — it counts on your record now`
      : e.kind === "failure" && e.state === "disputed"
        ? `@${e.counterparty} disputed ${e.job} — they say it is not what they asked for`
        : e.kind === "failure"
          ? `you handed ${e.job} back — it is open again, and it is on your record`
          : `${e.job} moved on your record — ${e.kind}`;
    out.push({
      id: causedBy("standing", e.id), kind: "standing", at: Number(e.at),
      says,
      href: `/brick/${e.job}`, who: e.counterparty, read: false,
    });
  }

  /* ── ④ ⛔ YOU NOW CLEAR A SOCIETY'S BAR, AND ITS CAUSE IS ③'s ROW ────────
     > *The row: "the STANDING EVENT that took you over it — the society is the
     > DESTINATION, not the cause. 'You clear a bar' is a comparison, not a row,
     > and `L2` writes a roster row only when you JOIN — which is precisely what
     > you have not done yet. So: no standing event, no notice."*
     ⚑ **A member who always cleared the bar is never told**, because no row
     ever caused it to become true. */
  const latest = evs[0];
  if (latest) {
    const mine = new Set(
      (await sql<{ label: string }>(
        `select s.label from society_members x join societies s on s.id = x.society_id
          where x.member_id = $1::uuid`, [me.id]).catch(() => []))
        .map((r) => r.label));

    /* ─── ⛔ AND THE EVENT HAS TO HAVE TAKEN THEM OVER IT ───────────────────
       > # ⛔ **DRIVEN AT 1440, AND THE SCREENSHOT IS THE FINDING: ONE DELIVERED BRICK PRODUCED SIX NOTICES.**
       > *One standing event and FIVE rooms — every open room in the directory
       > with a bar of zero — each saying* **"PR-2327 took you over
       > drive-mufp8nxf's bar."** *Which is false: nothing took them over a bar
       > of zero. They always cleared it.*
       ⛔ **THE LAW ALREADY SAID SO AND THE CODE DID NOT: "a member who always
       cleared the bar is never told."** *A room a member could have walked into
       yesterday is not news, and a bell that lists the directory the moment
       anything happens is the engagement machinery this round exists to refuse.*

       ⚑ **SO THE TEST IS "NOT CLEARED BEFORE THE EVENT", COMPUTED EXACTLY.**
       *`deliveryPoints` is a pure function of the posterior, so subtracting this
       event's own weight gives the figure as it stood one row ago — no replay,
       no second model, and the same arithmetic the surface prints.* **Only the
       two NUMERIC clauses can move on a standing event; domains, capital and
       entity kind are unchanged by it, which is why only those two are asked
       about the earlier state.** */
    const tr = trustOf(handle);
    const st = tr.standing;
    const w = Number(latest.weight ?? 1);
    const wasScore = tr.score
      - (deliveryPoints(st.alpha, st.beta)
         - deliveryPoints(latest.kind === "completion" ? st.alpha - w : st.alpha,
                          latest.kind === "completion" ? st.beta : st.beta - w));
    const wasDelivered = st.delivered - (latest.kind === "completion" ? 1 : 0);

    for (const s of SOCIETIES) {
      if (s.route !== "bar" || mine.has(s.id) || !s.bar) continue;
      /* ⛔ ONE HOME FOR THE BAR, AND IT IS `L2`'s. *`firstFail` returns the
         first clause that failed or `null`; a society with no bar returns
         `null` too, which is why `route === "bar"` is checked above rather
         than inferred from an empty list.* */
      if (firstFail(handle, s) !== null) continue;
      const clearedBefore = wasScore >= s.bar.minStanding && wasDelivered >= s.bar.minDelivered;
      if (clearedBefore) continue;
      out.push({
        /* ⛔ THE ID NAMES THE EVENT, NOT THE SOCIETY. *Two rooms opened by one
           delivery are two notices with one cause, and each one is read
           separately — which is why the society is in the key as well.* */
        id: causedBy("bar", latest.id, s.id), kind: "bar", at: Number(latest.at),
        says: `${latest.job} took you over ${s.name}'s bar — you can walk in`,
        href: `/society/${s.id}`, read: false,
      });
    }
  }

  /* ── ⑤ ⛔ A JOB YOU ISSUED WAS DELIVERED ────────────────────────────────

     > # ⛔ **THE JOB COULD NOT CLOSE, AND THIS IS WHY.**
     > *`deliverJob` sets `state='delivered'` and writes the holder's tick. **The
     > money releases on the ISSUER's tick** — and nothing anywhere told the
     > issuer there was one waiting. The product's own copy on that control says
     > "waiting on the issuer", and the issuer was not waiting, because the
     > issuer did not know.*

     ⛔ **DERIVED FROM THE `ticks` ROW, WHICH IS THE ROW THAT CAUSED IT.** *The
     law in this file's header: every notice names the row with an id that
     caused it, says what it changed for THIS member, and stops. There is no
     notices table and nothing writes a notice.*
     ⚑ *`unique (job_id, by)` on `ticks` means this cannot fire twice for one
     delivery, without a `distinct` anywhere.* */
  const delivered = await sql<{ job: string; who: string; at: string }>(
    `select j.label as job, m.label as who, t.at::text as at
       from ticks t
       join jobs j    on j.id = t.job_id
       join members m on m.id = t.member_id
      where j.issuer = $1::uuid
        and t.by = 'holder'
        and not exists (select 1 from ticks o where o.job_id = t.job_id and o.by = 'issuer')
      order by t.at desc limit $2::int`, [me.id, HOW_MANY]).catch(() => []);
  for (const d of delivered) {
    out.push({
      /* the job and the ticker: one delivery, one notice, read once */
      id: causedBy("delivered", d.job, d.who), kind: "delivered", at: Number(d.at),
      says: `@${d.who} delivered ${d.job} — the money releases when you tick it`,
      href: `/brick/${d.job}`, who: d.who, read: false,
    });
  }

  /* ── ⑥ ⛔ AND A JOB YOU ISSUED WAS HANDED BACK ──────────────────────────
     *`returnJob` sets `holder = null, state = 'open'` and writes a
     `standing_events` row for the member who handed it back — which is the row
     that caused this, and the one the issuer has to act on: a job nobody is
     holding is the issuer's to decide about.* ⚑ **Source ③ already tells the
     HOLDER about their own standing; this is the issuer's side of the same
     row, and the two ids differ by kind so `notice_read` cannot confuse them.** */
  const handed = await sql<{ id: string; job: string; who: string; at: string }>(
    `select e.id::text as id, e.job, m.label as who, e.at::text as at
       from standing_events e
       join jobs j    on j.label = e.job
       join members m on m.id = e.handle_id
      where j.issuer = $1::uuid and e.kind = 'failure' and e.handle_id <> $1::uuid
        and j.state = 'open' and j.holder is null
      order by e.at desc limit $2::int`, [me.id, HOW_MANY]).catch(() => []);
  for (const h of handed) {
    out.push({
      id: causedBy("handed-back", h.id), kind: "handed-back", at: Number(h.at),
      says: `@${h.who} handed ${h.job} back — it is open again and nobody is holding it`,
      href: `/brick/${h.job}`, who: h.who, read: false,
    });
  }

  /* ── ⑦ ⛔ THE OTHER SIDE HAS SAID HOW IT SHOULD END, AND YOU HAVE NOT ───

     > # ⛔ **IT SAYS THAT A PROPOSAL IS WAITING. IT NEVER SAYS WHAT IT IS.**
     > *`lib/db/endings.ts` is a standing decision and it is right: "the OTHER
     > side's sentence is deliberately not returned — a surface that could read
     > the other party's position before saying its own would turn a resolution
     > into a negotiation with one side holding the cards."*
     ⛔ **SO NO OUTCOME AND NO FIGURE IS SELECTED HERE, NOT EVEN TO BE THROWN
     AWAY.** *The query reads the job, the counterparty and the moment — a
     notice cannot leak a column it never fetched.*
     ⚑ *And it stops the moment this member says theirs: `not exists` on their
     own resolution, so it is a thing waiting on you rather than a fact about
     the past.* */
  const waiting = await sql<{ job: string; who: string; at: string }>(
    `select r.job, m.label as who, r.at::text as at
       from resolutions r
       join jobs j    on j.label = r.job
       join members m on m.id = (case when j.issuer = $1::uuid then j.holder else j.issuer end)
      where (j.issuer = $1::uuid or j.holder = $1::uuid)
        and r.said_by <> (select label from members where id = $1::uuid)
        and j.state = 'disputed'
        and not exists (
          select 1 from resolutions mine
           where mine.job = r.job
             and mine.said_by = (select label from members where id = $1::uuid))
      order by r.at desc limit $2::int`, [me.id, HOW_MANY]).catch(() => []);
  for (const w of waiting) {
    out.push({
      id: causedBy("waiting", w.job, w.who), kind: "waiting", at: Number(w.at),
      /* ⛔ THE WORDING CARRIES NOTHING. *"has said how it should end" is the
         FACT; what they said is on the page, after this member has said
         theirs.* */
      says: `@${w.who} has said how ${w.job} should end — it is waiting on your answer`,
      href: `/brick/${w.job}`, who: w.who, read: false,
    });
  }

  /* ── ⑧ ⛔ AND THE MONEY MOVED, WHICH BOTH OF YOU LEARN ──────────────────

     *The settlement rows land in `sayHowItEnds`, the job leaves `disputed`, and
     the only sentence produced is the `did()` returned to whoever PRESSED.*
     ⛔ **The party who spoke first was told nothing, ever — a member whose
     funds moved and who found out by reloading a page.**
     ⚑ **A split writes TWO settlement rows and a one-sided outcome writes one,
     so the id is keyed to the JOB, not to a row** — *"both learn it" is a
     statement about members, never about rows, and two rows must not become two
     notices.* */
  const moved = await sql<{ job: string; at: string }>(
    `select s.job, max(s.at)::text as at
       from settlements s
       join jobs j on j.label = s.job
      where j.issuer = $1::uuid or j.holder = $1::uuid
      group by s.job
      order by max(s.at) desc limit $2::int`, [me.id, HOW_MANY]).catch(() => []);
  for (const v of moved) {
    out.push({
      id: causedBy("moved", v.job), kind: "moved", at: Number(v.at),
      says: `${v.job} ended and the money moved — the rows are on the job`,
      href: `/brick/${v.job}`, read: false,
    });
  }

  /* ── what this member has already read ──────────────────────────────────── */
  const seen = new Set(
    (await sql<{ notice: string }>(
      `select notice from notice_read where member_id = $1::uuid`, [me.id]).catch(() => []))
      .map((r) => r.notice));
  for (const n of out) n.read = seen.has(n.id);

  return out.sort((a, z) => z.at - a.at).slice(0, HOW_MANY);
}

/** the figure on the bell, and it is a count of rows rather than a badge. */
export function unread(ns: Notice[]): number {
  return ns.filter((n) => !n.read).length;
}

/** ⚑ a member's name for a row that carries one, resolved once for the panel. */
export function nameOf(h: string | undefined): string | undefined {
  return h ? MEMBER_BY_HANDLE[h]?.name ?? `@${h}` : undefined;
}
