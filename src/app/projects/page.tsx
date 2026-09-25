import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Doorway } from "@/components/Doorway";
import { Label, H, Btn, Empty, DomainMark } from "@/components/prim";
import { Avatar } from "@/components/Picture";
import { BLOCKS, BRICKS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { blockRoll } from "@/lib/blocks";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { NOW, DAY } from "@/lib/taxonomy";
import { money } from "@/lib/fmt";

import { SURFACE_BY_SLUG } from "@/lib/surfaces";
import { hydrateProjects } from "@/lib/db/projects";
import { hydrateJobs } from "@/lib/db/jobs";

/* ⛔ ROUND 29 · N3 · THE PLACE'S NAME COMES FROM THE ONE LIST THAT HOLDS IT.
   *His words: "we had the studio replace the workshop but the workshop is still
   onthe front page." Six surfaces had TYPED the old name rather than read it,
   and a seventh wrote it into the stored record.* **`SURFACES` is where a place
   is named; nothing else may spell it.** */
const MAKE = SURFACE_BY_SLUG.make?.name ?? "Pantara Studio";

export const metadata = pageMeta("projects");
export const dynamic = "force-dynamic";

const gbp = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };
const day = (t: number) => new Date(t).toISOString().slice(0, 10);

/* ─── ROUND 18 · S14 · THE ONE DOOR HE HAS NOT GOT ───────────────────────────

   ⛔ **THERE WAS NO INDEX OF THE PROJECTS YOU ARE IN.** `/make` creates work,
   `/work` lists your own jobs, and a block was only ever reachable from a brick
   that happened to belong to one — so a member holding work across seventeen
   projects had seventeen places they could only arrive at sideways.

   ⚑ DRIVEN BEFORE BUILDING: `/make` holds two tabs, *Make work* and *What you
   accept*, and reads `BLOCKS` nowhere. The gap is real.

   ⛔ AND IT IS THE SIXTH RAIL LINK, WHICH IS THE WHOLE OF `S2`. The rail carries
   where you GO OFTEN; eighteen links would be the clutter he is describing.
   Five becomes six for the one destination that did not exist, and everything
   else is reached from the map on the front page.

   ── THE ONE DECISION THIS PAGE MAKES ───────────────────────────────────────

   ⛔ **WHAT IS WAITING ON YOU IS SEPARATED FROM WHAT IS WAITING ON SOMEBODY
   ELSE.** They are different problems: one is a thing you can go and do this
   afternoon, the other is a thing you can only watch. **A single count of "open"
   answers neither**, and an index that sorted by size would bury the one job
   that is actually stuck on you under sixteen that are not. */
export default async function ProjectsPage() {
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  /* ⛔ ROUND 36 · N3 · A MEMBER'S OWN PROJECTS, BESIDE THE FIXTURE'S. *This page
     read `BLOCKS` and the only writer of that array was `seed.ts`, so the work a
     member made this minute was invisible on the page built to index it.* */
  await hydrateJobs();
  await hydrateProjects();
  const you = await youAre();

  const hue = SURFACE_HUE.make;

  const mine = BLOCKS
    .map((b) => blockRoll(b.id))
    .filter((r): r is NonNullable<typeof r> => !!r)
    .filter((r) => r.block.owner === you || r.bricks.some((x) => x.holder === you || x.issuer === you))
    .map((r) => {
      /* ⛔ WAITING ON YOU: a job you hold that the clock is on, or a job you
         issued whose holder has handed it over and is waiting for your tick.
         Both are acts only you can perform. */
      const yoursToDo = r.bricks.filter((b) =>
        (b.holder === you && (b.state === "held" || b.state === "open"))
        || (b.issuer === you && b.state === "delivered" && !b.approvals.issuer));
      const theirs = r.bricks.filter((b) =>
        !yoursToDo.includes(b) && !["settled", "verified", "expired", "returned"].includes(b.state));
      const open = r.bricks.filter((b) => !["settled", "verified", "expired", "returned"].includes(b.state));
      const lands = open.length ? Math.max(...open.map((b) => b.deadline)) : null;
      const late = open.filter((b) => b.deadline < NOW).length;
      const people = [...new Set(r.bricks.map((b) => b.holder).filter(Boolean) as string[])];
      return { ...r, yoursToDo, theirs, lands, late, people };
    })
    /* ⛔ THE ONE STUCK ON YOU COMES FIRST, THEN THE LATE ONES, THEN THE REST.
       Sorting by size would bury the single job you could close this afternoon
       under sixteen projects that are somebody else's problem. */
    .sort((a, z) => (z.yoursToDo.length - a.yoursToDo.length) || (z.late - a.late) || (z.gbp - a.gbp));

  const onYou = mine.filter((r) => r.yoursToDo.length > 0);
  const firstOnYou = onYou[0] ?? null;
  const totalYours = mine.reduce((t, r) => t + r.yoursToDo.length, 0);

  return (
    <Shell title="My Projects" hue={hue} wide>
      <div style={{ display: "grid", gap: 24, paddingTop: 6 }}>
        <Doorway
          shape="doctrine"
          eyebrow="My Projects"
          icon="split"
          hue={hue}
          job="Every project you are in"
          fact="A project is several jobs with the order between them kept. You are in one because you hold work in it, issued work into it, or run it — nobody adds you to a project and nobody can take you out of one you have finished work in."
          state={[
            { figure: String(mine.length), label: mine.length === 1 ? "project you are in" : "projects you are in" },
            { figure: String(totalYours), label: "jobs across them waiting on you" },
            { figure: String(mine.reduce((t, r) => t + r.late, 0)), label: "past their date, anywhere in them" },
            { figure: gbp(mine.reduce((t, r) => t + r.gbp, 0)), label: "carried by the work you are part of" },
          ]}
          actions={firstOnYou
            ? <Btn href={`/block/${firstOnYou.block.id}`} tone="brand">Open the one waiting on you</Btn>
            : <Btn href="/make?t=make" tone="brand">Make a project</Btn>}
        />

        {!mine.length ? (
          <Empty title="You are not in a project yet" hue={hue}>
            A project finds you: take a job that belongs to one, or make one in {MAKE}.
          </Empty>
        ) : (
          <section style={{ display: "grid", gap: 16 }}>
            <H level={2} sub={onYou.length
              ? `${onYou.length} of them ${onYou.length === 1 ? "is" : "are"} waiting on something only you can do. Those are first.`
              : "Nothing in any of them is waiting on you."}>
              Every project you are in
            </H>
            <div className="pj-list">
              {mine.map((r) => (
                <Link key={r.block.id} href={`/block/${r.block.id}`} className="pj"
                  data-you={r.yoursToDo.length ? "" : undefined}>
                  <span className="pj-head">
                    <DomainMark id={r.block.domain} size={26} />
                    <b>{r.block.name}</b>
                    <i className="fig">{r.block.id}</i>
                    {r.yoursToDo.length > 0 && (
                      <em className="pj-you">
                        {r.yoursToDo.length} on you
                      </em>
                    )}
                    <span className="fig pj-gbp">{gbp(r.gbp)}</span>
                  </span>

                  {/* ⛔ HOW FAR THROUGH, AS THE TWO NUMBERS IT ACTUALLY IS.
                      `done of total` is a fact somebody can check against the
                      graph on the block page; a percentage is that fact with
                      the denominator thrown away. */}
                  <span className="pj-bar" aria-hidden>
                    <i style={{ width: `${Math.round((r.done / Math.max(1, r.total)) * 100)}%`, background: DOMAIN_HUE[r.block.domain].solid }} />
                  </span>

                  <span className="pj-facts">
                    <span><b className="fig">{r.done}</b> of {r.total} closed</span>
                    <span><b className="fig">{r.ready.length}</b> can begin today</span>
                    {r.lands && (
                      <span data-late={r.late ? "" : undefined}>
                        lands <b className="fig">{day(r.lands)}</b>
                        {r.late > 0 && ` · ${r.late} past`}
                      </span>
                    )}
                  </span>

                  <span className="pj-who">
                    {r.people.slice(0, 6).map((h) => <Avatar key={h} handle={h} size={22} />)}
                    <i>
                      {r.people.length
                        ? `${r.people.length} ${r.people.length === 1 ? "person holds" : "people hold"} work in it`
                        : "nobody has taken anything yet"}
                      {r.block.owner !== you && ` · ${MEMBER_BY_HANDLE[r.block.owner]?.name?.split(" ")[0] ?? r.block.owner} runs it`}
                    </i>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </Shell>
  );
}
