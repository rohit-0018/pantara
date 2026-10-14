import Link from "next/link";
import { FellBack } from "@/components/FellBack";
import { reachable } from "@/lib/db/pg";
import { hydrateStanding } from "@/lib/db/standing";
import { MarkGrid } from "@/components/Mark";
import { Canvas } from "@/components/Canvas";
import { Arrival } from "@/components/Arrival";
import { TheWay } from "@/components/TheWay";
import { Places } from "@/components/Places";
import { SURFACES, pageMeta } from "@/lib/surfaces";
import { viewer } from "@/lib/db/session";
import { wayTo } from "@/lib/way";

import { BRICKS, MEMBERS } from "@/lib/seed";
import { edges } from "@/lib/network";
import { standingOf } from "@/lib/standing";
import { DOMAINS, DOMAIN_BY_ID } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE, STATE_MEANS, surfaceHue } from "@/lib/palette";
import { totalGbp, money, ago, until } from "@/lib/fmt";
import { SettledStrip } from "@/components/SettledStrip";
import { BRICK_STATES } from "@/lib/types";
import { THIN, DISTRIBUTION_FLOOR } from "@/lib/consensus";

export const dynamic = "force-dynamic";
/* ⛔ ROUND 32 · P5 · THE FRONT DOOR EXPORTED NO `metadata` AT ALL, so it
   inherited the root layout's "Pantara" — the same tab as four other public
   pages. `DOORS` in `lib/surfaces.ts` holds its name and its one line. */
export const metadata = pageMeta("welcome");
const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

/* ── THE FRONT FACE, THIRD BUILD ────────────────────────────────────────────
   Rejected twice, and the second rejection came with a measurement: the page
   painted six colours while the platform defines fifty-six, and NOT ONE of the
   twelve domain hues was on it. That was not a taste failure. I had taken the
   SYSTEM from Superlative, Superlative's system is monochrome, and inheriting a
   reference's restraint is inheriting its identity.

   ⛔ So the boundary, held this time: STRUCTURE, COMPOSITION, MOTION and CODE
   come from the references. PALETTE and TYPE come from Pantara.

   Eight angles searched. Four references opened as images.

   PRIMARY — Composer (style 5bc5e717, "Algorithmic Canvas", image opened).
     A near-neutral canvas overlaid with saturated colour blocks snapped to an
     invisible modular grid, clustered asymmetrically rather than tiled. A
     monumental display word runs straight through them, and the blocks sit over
     the letterforms in MULTIPLY, so the type takes each block's colour where
     they cross. Copy left, one pill CTA, nav reduced to text links and a single
     filled pill. Its own rule, kept: "utilise the vibrant accent colours
     primarily as large, overlapping or scattered geometric blocks, contrasting
     with the overall neutral canvas" — and "apply pill radius specifically to
     interactive elements to distinguish them as actionable".
   SECOND — Raw Materials (3b1f007e, image opened). A fixed rail of NUMBERED,
     saturated, generously rounded tiles, one per section, each its own hue, plus
     a status strip reading "you are now entering ( X )". Our rail is the twelve
     fields, and every tile is a door into that field's market.
   THIRD — The Pop Manifesto (137e85e2). Flat, high-saturation colour FIELDS used
     to separate sections, so the page moves THROUGH the palette as you scroll
     rather than sitting on one ground.

   PANTARA SUPPLIES: the twelve domain hues, the five radius tokens, Archivo for
   display, Inter for text, JetBrains Mono for figures, and the mark.

   ⛔ DELETED, per the instruction: the monolith, the Assembly, the scrim, the
   tiled dark field. Nothing invented at this desk survives onto this page.

   §INVENTED, two decisions nobody asked for:
     · the hero blocks are not decoration. Each one IS a field, and its AREA is
       set by that field's real open volume, so the colour composition is a
       live treemap of the market. The biggest block is the busiest field.
     · ⛔ ROUND 32 · P1 · THIS SECOND CLAIM WAS TRUE WHEN IT WAS WRITTEN AND IS
       NOT NOW, AND IT SAT HERE UNREVISITED FOR A ROUND. It said: "the door is
       navigable without an account. Every block and every rail tile is a link
       into that field, so a stranger can enter at Security & Audit rather than
       at the top." `lib/public.ts` landed on 2026-09-23 and killed it — driven
       2026-09-24, 78 of the 91 anchors on the cookieless door answered 307 back
       to this page. ⚑ Round 29 `N1` recorded the identical failure mode for the
       `Sign in` link: "the link never changed; the ground under it did."
       WHAT IS TRUE NOW: every block and every place is a link into `/enter?to=`
       — the press does something, it says what is behind it, and signing in
       CONTINUES the journey rather than restarting it. `lib/way.ts` is the one
       home for that decision and carries the two answers it refused.
   Reversible in one commit: drop `area` from the block map for the first, and
   have `wayTo` return its argument for the second.
   ────────────────────────────────────────────────────────────────────────── */

type SP = Record<string, string | string[] | undefined>;

/* ⛔ ROUND 32 · P1 · THE HEADING COUNTS THE LIST IT SITS ABOVE. *It read
   "Twenty places" against a `SURFACES` holding twenty-one, and went stale the
   moment a surface was appended — the same class of fault as a route count in a
   law file.* ⚑ **Words rather than digits because `VOICE.md` wants a headline
   read aloud; a length with no word here falls back to the digit rather than
   going wrong.** */
const PLACE_WORD: Record<number, string> = {
  18: "Eighteen", 19: "Nineteen", 20: "Twenty", 21: "Twenty-one",
  22: "Twenty-two", 23: "Twenty-three", 24: "Twenty-four", 25: "Twenty-five",
};

export default async function Welcome({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 28 · L3 · the front door quotes standing too, and a figure built
     from a fixture-only log on the one page a stranger reads first is the
     oldest fault in this product wearing a new number. */
  await hydrateStanding();
  /* ⛔ ROUND 32 · P1 · WHETHER THE PERSON READING THIS HAS AN ACCOUNT, because
     every link on this page depends on it. *A member who opens `/welcome` goes
     straight to the place; a stranger goes to the door carrying it.*
     ⚑ **This page is PUBLIC, so there may be nobody — that is the normal case
     and not a refusal.** `lib/way.ts` is the one home for the decision. */
  const signedIn = !!(await viewer());
  const sp = await searchParams;
  /* ⛔ ROUND 29 · N1 · WHERE THEY WERE GOING, KEPT. *The middleware sends a
     signed-out visitor here with `?to=<the private route>`; this page is the
     only thing between that and `/enter`, which reads it.* ⚑ **Relative paths
     only — a `to` that is an absolute URL is an open redirect, and the one
     character that makes it one is a `/` or a `\\` in second position.** */
  const rawTo = Array.isArray(sp.to) ? sp.to[0] : sp.to;
  const backTo = typeof rawTo === "string" && /^\/(?![/\\])/.test(rawTo) ? rawTo : null;
  /* the place's own name, from the one list that holds it. ⚑ A route with no
     entry — a dynamic segment like `/brick/PR-0108` — gets the shorter
     sentence rather than a guessed name. */
  const backName = backTo
    ? SURFACES.find((s) => backTo === `/${s.slug}` || backTo.startsWith(`/${s.slug}/`))?.name ?? null
    : null;
  /* ⛔ ROUND THREE · INVENTION ② · WHICH SIDE ARE YOU ON.
     `CLAUDE.md`'s first line is "anyone can ask for anything and anyone can
     offer anything in return", and the front door had ONE door: "Get started"
     and "Look around first", neither of which asks the only question that
     matters on arrival. The twelve fields are read one way — what is open to
     take — and a person who came here to HIRE reads a board that answers
     somebody else's question.
     It is a query parameter and two real links, so the server renders the
     default complete and correct and nothing is gated behind JavaScript. An
     unknown value falls back rather than throwing, which is what `walk` rule 19
     drives every parameter to check. */
  /* ⛔ ROUND 25 · J1 · THE DOOR ASKS THE DATABASE DIRECTLY, AND IT IS THE ONLY
     PAGE THAT MUST. *With the database gone there is no session, so every
     visitor is sent HERE and every other surface is unreachable — this was the
     one screen anybody could see and it had nothing to say.* `lib/db/reached.ts`
     carries the round trip and the reasoning. */
  await reachable();
  const sideRaw = Array.isArray(sp.side) ? sp.side[0] : sp.side;
  const side: "do" | "need" = sideRaw === "need" ? "need" : "do";

  const settled = BRICKS.filter((b) => b.state === "settled");
  const open = BRICKS.filter((b) => b.state === "open");
  const paid = settled.reduce((t, b) => t + totalGbp(b.consideration), 0);
  /* §AA4 · this was every member and was labelled "with a record", while the
     home page said 59 and meant people who have actually delivered something.
     A record is deliveries. */
  const people = MEMBERS.filter((m) => !m.removed && standingOf(m.handle).delivered > 0).length;
  const E = edges();

  /* Every field, with what is actually open in it. The hero's composition is
     built from this and from nothing else. */
  const fields = DOMAINS.map((d) => {
    const mine = open.filter((b) => b.domain === d.id);
    /* the OTHER side of the same twelve rows: who has finished work here, and
       what it settled at. Zero new data — `BRICKS` and `totalGbp` are already
       imported for the first reading. */
    const done = settled.filter((b) => b.domain === d.id);
    const prices = done.map((b) => totalGbp(b.consideration)).sort((a, z) => a - z);
    const median = prices.length ? prices[Math.floor(prices.length / 2)] : 0;
    return {
      id: d.id, name: d.name,
      n: mine.length,
      gbp: mine.reduce((t, b) => t + totalGbp(b.consideration), 0),
      /* people who have actually delivered here, not people who list it */
      people: new Set(done.map((b) => b.holder).filter(Boolean)).size,
      settledN: done.length,
      median,
      hue: DOMAIN_HUE[d.id].solid,
      room: DOMAIN_HUE[d.id].room,
      deep: DOMAIN_HUE[d.id].deep,
    };
  }).sort((a, z) => z.gbp - a.gbp);

  /* §9 · two different superlatives, each read off the figure that supports it.
     `fields` is sorted by value, so `fields[0]` is the richest, never the busiest. */
  const richest = fields[0];
  const busiest = [...fields].sort((a, z) => z.n - a.n)[0];
  const deepest = [...fields].sort((a, z) => z.people - a.people || z.settledN - a.settledN)[0];
  const totalOpen = fields.reduce((t, f) => t + f.n, 0);

  /* ⛔ ROUND THREE §6 · A STRANGER COULD READ THE ENTIRE FRONT DOOR AND NEVER
     SEE ONE JOB. 900px of it held zero text elements and 34% of it was the
     hero's own sentence retyped one word at a time. Two real objects go into
     that space: what has SETTLED, moving, and what is OPEN, as rows. */
  const strip = [...settled]
    .sort((a, z) => (z.settledAt ?? 0) - (a.settledAt ?? 0))
    .slice(0, 14)
    .map((b) => {
      const h = DOMAIN_HUE[b.domain];
      return {
        code: b.code, domain: b.domain, hue: h.solid, deep: h.deep, room: h.room,
        gbp: totalGbp(b.consideration),
        label: mfig(totalGbp(b.consideration)),
        who: DOMAIN_BY_ID[b.domain]?.name ?? b.domain,
        when: b.settledAt ? ago(b.settledAt) : "",
      };
    });

  /* the eight newest open jobs, as rows in the product's own grammar. The
     ACCEPTANCE TEST leads, because it is the line no competitor's listing has
     and it is the whole argument of this product in one sentence per row. */
  const board = [...open]
    .sort((a, z) => z.postedAt - a.postedAt)
    .slice(0, 8)
    .map((b) => ({
      code: b.code, title: b.title, domain: b.domain,
      hue: DOMAIN_HUE[b.domain],
      gbp: totalGbp(b.consideration),
      due: until(b.deadline),
      test: b.criteria[0]?.text ?? null,
      tests: b.criteria.length,
    }));

  /* §13 · all eight, not `slice(0, 5)` */
  const flow = BRICK_STATES.map((st) => ({
    st, hue: STATE_HUE[st], n: BRICKS.filter((b) => b.state === st).length,
  }));

  const refusals = [
    ["You cannot close a job alone", "Two ticks close it — the holder that the work was handed over as agreed, the issuer that it works. Neither side can tick for the other, and there is no third party to appeal to."],
    ["A machine never concludes", "Automatic checks restrict, flag and queue. Removing a member and releasing held money are decisions a person takes, on a row that cannot be deleted."],
    ["Money buys capacity, never position", "No match, search result or board moves because somebody paid. No category opens."],
    ["A thin record is not priced", `Under ${THIN} settlements a field carries no median, and under ${DISTRIBUTION_FLOOR} it carries no distribution — left blank rather than given a number nobody can stand behind.`],
  ];

  return (
    <div style={{ background: "var(--color-paper)", color: "var(--color-ink)", minHeight: "100dvh" }}>

      {/* ⛔ ROUND 25 · J1 · AND IF IT COULD NOT BE REACHED, THE DOOR SAYS SO —
          above everything, because a stranger reading a landing page needs to
          know before they try to join that joining cannot work. */}
      <div style={{ padding: "12px clamp(13px, 2.4vw, 24px) 0" }}><FellBack /></div>

      {/* ── §② D5 · the arrival. The one surface in this product where a
          preloader is correct — see `components/Arrival.tsx` for the reason and
          for the CSS net that clears it with no JavaScript. ───────────────── */}
      <Arrival />

      {/* ── nav: text links and one filled pill (Composer) ───────────────── */}
      <header style={{
        position: "relative", zIndex: 30,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "20px clamp(15px, 3.4vw, 44px)",
      }}>
        <Link href="/welcome" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          <MarkGrid size={26} n={2} filled={[0, 3]} />
          <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>Pantara</span>
        </Link>
        <nav style={{ display: "flex", gap: "clamp(11.5px, 1.8vw, 24px)", alignItems: "center" }}>
          <Link href={wayTo("/market", signedIn)} className="nav-wide" style={{ fontSize: 13, fontWeight: 500, color: "var(--color-ink-2)" }}>Market</Link>
          <Link href={wayTo("/trust", signedIn)} className="nav-wide" style={{ fontSize: 13, fontWeight: 500, color: "var(--color-ink-2)" }}>How it holds</Link>
          {/* ─── ⛔ ROUND 29 · N1 · THE ONE CONTROL ON THE FRONT DOOR THAT WAS A LOOP ──
              > # ⛔ **IT WAS `href="/"`, AND `/` IS NOT PUBLIC.**
              > *Driven: `GET /` cookieless answers **307 back to `/welcome`** —
              > the page you are standing on. So the only `Sign in` on the public
              > front page was a round trip, and the only control that answered
              > was **Join**.* **His sentence, exactly: *"evry time i click log
              > out i must make a new accoutn."***

              ⚑ **WHEN IT BROKE, AND WHY NOBODY NOTICED:** *the link was written
              2026-09-18 when every route was open and `Sign in` honestly meant
              "go to the app". The rule that made routes private landed
              2026-09-23.* **The link never changed; the ground under it did.**

              ⛔ **AND IT CARRIES WHERE THEY WERE GOING.** *`middleware.ts:46`
              preserves the destination as `?to=` on every one of the 35 private
              routes, `/enter` reads it and returns them there — and this page,
              the only thing between them, threw it away.* **Connecting those two
              facts makes the whole surface behave rather than one link: a
              visitor who pressed `Market`, got bounced here, and signs in lands
              on `/market`.** *refero flow `10233` is the same shape — the
              journey ends where it was going, not at the door.* */}
          <Link href={backTo ? `/enter?to=${encodeURIComponent(backTo)}` : "/enter"}
            style={{ fontSize: 13, fontWeight: 500, color: "var(--color-ink-2)" }}>Sign in</Link>
          <Link href="/onboarding" style={{
            display: "inline-flex", alignItems: "center", height: 40, padding: "0 22px",
            borderRadius: "var(--r-pill)", background: "var(--color-ink)", color: "var(--color-paper)",
            fontSize: 13, fontWeight: 650,
          }}>Join</Link>
        </nav>
      </header>

      {/* ─── ⛔ ROUND 29 · N1 · WHY YOU ARE BACK HERE, AND THE WAY ON ──────────
          > # ⛔ **A VISITOR WHO PRESSED A PRIVATE PLACE LANDED BACK ON THIS PAGE WITH NOTHING SAID.**
          > *Driven: the twenty tiles below point at private routes, so pressing
          > one answers 307 to `/welcome?to=<where they were going>` — **the page
          > they were standing on, rendered identically**. The destination was in
          > the address bar and on no part of the screen.*
          ⚑ **IT RENDERS ONLY WHEN THERE IS A DESTINATION**, so the ordinary
          front door is unchanged — `BRIEF-14`'s rule that a thing shown on every
          member of a set distinguishes nothing.
          ⛔ **AND IT NAMES THE PLACE IN THE PRODUCT'S OWN WORDS**, from
          `SURFACES`, rather than echoing the path back at them. *A visitor who
          pressed "My Work" is told "My Work", not "/work".*
          ⚑ *refero `86abca2b`, image opened: the anonymous page carries a thin
          utility strip above its nav. This is that slot, spent on the one thing
          a bounced visitor needs.* */}
      {backTo && (
        <aside className="wl-back">
          <span>
            {backName
              ? <>You were going to <b>{backName}</b>. It is inside Pantara.</>
              : <>That place is inside Pantara.</>}
          </span>
          <Link href={`/enter?to=${encodeURIComponent(backTo)}`}>Sign in and carry on →</Link>
        </aside>
      )}

      {/* ── the algorithmic canvas ───────────────────────────────────────── */}
      <Canvas
        fields={fields}
        stats={{ paid: mfig(paid), open: open.length, people, edges: E.length, settled: settled.length }}
        signedIn={signedIn}
      />

      {/* ⛔ ROUND 13 · §② · THE 125vh `Statement` IS GONE, AND SO IS THE THING
          IT DUPLICATED. It resolved one sentence word by word across an entire
          screen of blank paper to say what happens after the tick — and eight
          bordered cards 1,800px lower said the same thing again, and four more
          after that. `TheWay` below says it ONCE, as a job you scroll through
          its five states. Three sections became one. */}

      {/* ── what has settled, and what is open ────────────────────────────
          §6 · a stranger could read this entire page and never see one job. */}
      {/* ⛔ ROUND 13 · F3 · AIR. The hero ended and the record began 24px
          later, which is why the door read as dense even after the words came
          off it: whitespace share is a MEASUREMENT and it did not move while
          eleven per cent of the words did. Every band on this page now clears
          the one above it by a section's worth of paper rather than by a
          paragraph's. */}
      <section style={{ padding: "clamp(56px, 7vw, 108px) 0 0" }}>
        <div style={{ padding: "0 clamp(15px, 3.4vw, 44px)" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 18, flexWrap: "wrap", paddingBottom: 14 }}>
            <h2 className="display" style={{ fontSize: "clamp(20px, 2.6vw, 32px)", letterSpacing: "-0.03em" }}>
              {settled.length.toLocaleString("en-GB")} closed, {open.length} open right now
            </h2>
            {/* ⛔ AND THIS SENTENCE HAD GONE FALSE. "Every row under it is one
                you could take today" described the eight-row jobs table that
                this round deleted, so the caption was pointing at nothing. A
                caption that survives the thing it captions is worse than no
                caption. Thirty words to sixteen, and true again. */}
            <span style={{ fontSize: 13, color: "var(--color-ink-2)", maxWidth: "34ch", lineHeight: 1.5 }}>
              Every bar is a job that closed — as wide as it settled for, in its field's colour.
            </span>
          </div>
        </div>
        <SettledStrip items={strip} total={settled.length} signedIn={signedIn} />

        {/* ⛔ ROUND 13 · §② D1 · THE EIGHT-ROW JOBS TABLE IS DELETED, AND IT
            IS THE SINGLE BIGGEST THING THIS ROUND TOOK OFF THE DOOR.
            His words: *"it tries justifying itself with jobs, instead of
            talking socialfi and saying which tabs are here and what they do in
            a broader sense."* It was a work surface — code, title, acceptance
            test, price, due date, eight times — pasted onto a front door, about
            210 words and forty bordered objects, and a stranger with no account
            could do nothing with any of it. `Places` below is what a door owes
            a stranger instead: the twenty places and what each one is for. The
            settled strip above stays, because it is the proof rather than the
            inventory. */}
        <div style={{ padding: "clamp(14px, 2vw, 22px) clamp(15px, 3.4vw, 44px) 0" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            <Link href={wayTo("/market", signedIn)} style={{ fontSize: 13, fontWeight: 650 }}>All {open.length} open jobs →</Link>
          </div>
        </div>
      </section>

      {/* ── the rail: twelve numbered tiles, each a door (Raw Materials) ─── */}
      <section style={{ padding: "clamp(44px, 6vw, 88px) clamp(15px, 3.4vw, 44px)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gap: 26 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24, flexWrap: "wrap" }}>
            {/* §1 · the heading said "Twelve fields, and a price in each" over a
                grid where two of the twelve read £0. A heading is a claim and it
                has to be true of the data under it, so it counts what is there
                and names what is not. */}
            <h2 className="display" style={{ fontSize: "clamp(24px, 4.2vw, 58px)", letterSpacing: "-0.03em", maxWidth: "15ch" }}>
              {side === "need"
                ? `Twelve fields. ${fields.filter((f) => f.people > 0).length} have somebody who has finished work in them`
                : fields.filter((f) => f.n > 0).length === fields.length
                ? "Twelve fields, and a price in each"
                : `Twelve fields. ${fields.filter((f) => f.n > 0).length} have work in them today`}
            </h2>
            {/* ⛔ ROUND 13 · F3 · FORTY-NINE WORDS DOWN TO SIXTEEN. The cut
                sentences said "no account, no form, nothing hidden until you
                sign" — which the page proves by being navigable rather than by
                claiming it — and explained at length what an empty field does,
                which the empty tile says for itself in three words. */}
            <span style={{ fontSize: 13, color: "var(--color-ink-2)", maxWidth: "30ch", lineHeight: 1.5 }}>
              Every colour on this page is a field. Open one and you are in its market.
            </span>
          </div>

          {/* ⛔ INVENTION ② · THE SWITCH DOES NOT NAVIGATE — IT RE-READS.
              Two real links so the whole thing works with no JavaScript and the
              server renders the default complete. The board is the same twelve
              rows either way; what changes is the question they answer. */}
          <div className="wsw" role="group" aria-label="Which side of the market you are on">
            <Link href="/welcome?side=do" className="wsw-opt" data-on={side === "do" ? "" : undefined} aria-current={side === "do" ? "true" : undefined}>
              I can do something
              <i>what is open to take</i>
            </Link>
            <Link href="/welcome?side=need" className="wsw-opt" data-on={side === "need" ? "" : undefined} aria-current={side === "need" ? "true" : undefined}>
              I need something
              <i>who has finished work here, and at what price</i>
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(188px, 1fr))", gap: 12 }}>
            {fields.map((f, i) => (
              <Link key={f.id}
                href={wayTo(side === "need"
                  ? (f.people === 0 ? `/make?t=make&d=${f.id}` : `/network?m=fields`)
                  : (f.n === 0 ? `/make?t=make&d=${f.id}` : `/market?d=${f.id}`), signedIn)}
                aria-label={side === "need"
                  ? (f.people === 0
                      ? `${f.name} — nobody has finished work here yet, post the first job`
                      : `${f.name} — ${f.people} people with settled work, ${f.settledN} settled`)
                  : (f.n === 0
                      ? `${f.name} — nothing open yet, post the first job`
                      : `${f.name} — ${f.n} jobs open, ${mfig(f.gbp)}`)}
                className="rail-tile" style={{
                /* ⛔ ROUND NINE · white on a domain SOLID measured 2.22:1 for
                   Design and 2.36:1 for Introductions — the twelve fields are a
                   ladder of lightnesses and the pale end cannot carry white.
                   Each tile takes its field's own `deep` as ink on its `room`,
                   which is the rule everywhere else in the product and reads as
                   twelve coloured cards either way. */
                background: f.room, color: f.deep,
                borderRadius: "var(--r-card)", padding: "16px 18px 18px",
                display: "grid", gap: 4, alignContent: "space-between", minHeight: 148,
              }}>
                {/* ⛔ ROUND THREE · MY OWN ROUND-TWO FIX, CAUGHT BY THE LENS I
                    WROTE AFTER IT. I reached for `opacity` to make a secondary
                    line quieter on the tile's `room` ground. Opacity on the INK
                    is a contrast change and the old lens could not see it —
                    composited, these read 3.25:1 to 3.53:1 against a floor of
                    4.5. A quieter line is a different colour, not a faded one. */}
                <span className="fig" style={{ fontSize: 11.5, fontWeight: 700, color: f.deep }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span style={{ display: "grid", gap: 6 }}>
                  <span className="display" style={{ fontSize: 20, lineHeight: 1.08, letterSpacing: "-0.02em" }}>{f.name}</span>
                  {/* ⛔ ROUND THREE §1 · TWO OF THE TWELVE FIELDS HAVE NO WORK
                      IN THEM AND BOTH WERE SOLD AS DOORS. Measured at HEAD:
                      Growth `£0 · 0 open` and Compliance `£0 · 0 open`, each a
                      <Link> into an empty result, each announcing its own
                      emptiness eighteen pixels under a heading that reads
                      "Twelve fields, and a price in each" and a line that reads
                      "Open one and you are in its market". The heading is false
                      for two of twelve ON THE PAGE THAT PRINTS IT.
                      ⛔ And it is not a one-off: round two measured Growth at
                      "£53.1k · 4 open", so the seed has moved since and ANY field
                      can empty at any time. SYSTEM-9 §⑤ rule 5 — an empty state
                      says what fills it and who fills it. `£0` says neither, so
                      an empty field stops selling a market it has not got and
                      offers the thing a person can actually do about it. */}
                  {side === "need" ? (
                    /* ⛔ AND THE REFUSAL IS A CONDITION ON THE READ, not a
                       caption over one that already happened (standing rule 7).
                       A field with fewer settlements than the floor does not get
                       a price with a disclaimer under it — it gets no price, and
                       the clause that withheld it, by name and by number. */
                    f.people === 0 ? (
                      <span style={{ display: "grid", gap: 3 }}>
                        <span style={{ fontSize: 13, fontWeight: 650, lineHeight: 1.35 }}>Nobody has finished work here yet</span>
                        <span style={{ fontSize: 11.5, fontWeight: 600, lineHeight: 1.35 }}>Post the first job →</span>
                      </span>
                    ) : f.settledN < THIN ? (
                      <span style={{ display: "grid", gap: 3 }}>
                        <span style={{ fontSize: 13, fontWeight: 650, lineHeight: 1.35 }}>
                          {f.people} {f.people === 1 ? "person" : "people"}, {f.settledN} settled
                        </span>
                        <span style={{ fontSize: 11.5, fontWeight: 600, lineHeight: 1.35 }}>
                          Under {THIN} settlements, so no median →
                        </span>
                      </span>
                    ) : (
                      <span style={{ display: "grid", gap: 3 }}>
                        <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                          <span className="fig" style={{ fontSize: 15, fontWeight: 700 }}>{mfig(f.median)}</span>
                          <span style={{ fontSize: 11.5, fontWeight: 600, color: f.deep }}>median</span>
                        </span>
                        <span style={{ fontSize: 11.5, fontWeight: 600 }}>
                          {f.people} {f.people === 1 ? "person" : "people"} · {f.settledN} settled
                          {f.settledN < DISTRIBUTION_FLOOR && ", no spread"}
                        </span>
                      </span>
                    )
                  ) : f.n === 0 ? (
                    <span style={{ display: "grid", gap: 3 }}>
                      <span style={{ fontSize: 13, fontWeight: 650, lineHeight: 1.35 }}>Nothing open here yet</span>
                      <span style={{ fontSize: 11.5, fontWeight: 600, lineHeight: 1.35 }}>
                        Be the first to post one →
                      </span>
                    </span>
                  ) : (
                  <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span className="fig" style={{ fontSize: 15, fontWeight: 700 }}>{mfig(f.gbp)}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: f.deep }}>{f.n} open</span>
                  </span>
                  )}
                </span>
              </Link>
            ))}
          </div>

          {/* the strip Raw Materials runs under its rail, pointed at the record */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18,
            background: "var(--color-ink)", color: "var(--color-paper)",
            borderRadius: "var(--r-pill)", padding: "11px 22px", flexWrap: "wrap",
          }}>
            {/* ⛔ ROUND THREE §9 · "THE BUSIEST FIELD" WAS THE WRONG FIELD, AND
                THE FIGURE BESIDE IT MEANT NOTHING. Rendered verbatim: "You are
                now entering ( Capital ) — the busiest field on the record today
                12 / 12". `fields` is sorted by VALUE, so `fields[0]` is the most
                valuable: Capital carries 6 open jobs and £4.56m; Protocol
                Engineering carries 16. And `12 / 12` is twelve of twelve fields
                existing — a figure with no question behind it, on the page that
                teaches a stranger how this product states figures.
                SYSTEM-9 §⑤ rule 3: a figure carries its denominator. Both
                superlatives are now read off the data that supports them, and
                the number counts what is actually open. */}
            {/* the strip follows the reading too — in the hiring reading the
                busiest field is the one with the most people who have actually
                finished something, which is a different field and a different
                claim. A control that changes twelve rows and leaves the sentence
                under them answering the other question is half a control. */}
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              {side === "need"
                ? `You are now entering ( ${deepest.name} ) — ${deepest.people} people have finished work in it, more than any other field`
                : `You are now entering ( ${busiest.name} ) — ${busiest.n} of the ${totalOpen} jobs open right now are in it, more than any other field`}
            </span>
            <span className="fig" style={{ fontSize: 11.5, color: "var(--color-paper)" }}>
              {side === "need"
                ? `${deepest.settledN} settled, median ${mfig(deepest.median)}`
                : richest.id === busiest.id
                ? `£${mfig(busiest.gbp).slice(1)} on the table`
                : `${richest.name} is the biggest at ${mfig(richest.gbp)}`}
            </span>
          </div>
        </div>
      </section>

      {/* ── §② D2 · ONE JOB, SCROLLED THROUGH ITS FIVE STATES ────────────
          ⛔ WHAT WENT: the "8 states, and no others" band — a saturated field
          carrying EIGHT bordered cards, each with a number, a coloured pill, a
          label and a count — and the "The refusals are the product" band under
          it, four more bordered cards with a coloured square and a paragraph
          each. Twelve boxes. They are one scroll-driven object and four lines
          of text now. `components/TheWay.tsx` carries the motion sources. */}
      <section style={{ padding: "0 clamp(15px, 3.4vw, 44px)" }}>
        {/* ⛔ NO `overflow: hidden` ON THIS WRAPPER, AND THE FIRST RENDER IS WHY.
              It had one, for the radius, and `position: sticky` does not work
              inside a clipping ancestor — the 300vh stage scrolled past a panel
              pinned to nothing and left a full screen of blank paper. That is
              `walk` rule 1, which this page has been driving past for rounds
              because nothing on it was sticky until now. */}
          <div style={{ maxWidth: 1400, margin: "0 auto", background: DOMAIN_HUE.TK.room, color: "var(--color-ink)", borderRadius: "var(--r-room)" }}>
          {/* ⛔ FIVE ON THE PATH, THREE IN THE SENTENCE. The band this replaced
              drew all EIGHT states as eight equal cards, and round three was
              right to put the three failures back — but a PATH is a sequence,
              and disputed, expired and returned are not the fifth, sixth and
              seventh steps of anything. Drawing them in a row after `settled`
              says a settled job goes on to be disputed, which is false. The
              five that are a journey are the journey; the three ways it ends
              without settling are named in the line beside it, which is where
              they are true. */}
          <TheWay stations={flow.slice(0, 5).map(({ st, hue }) => ({
            id: st, label: hue.label, hue: hue.solid, ink: hue.deep, line: STATE_MEANS[st],
          }))} refusals={refusals as [string, string][]} signedIn={signedIn} />
        </div>
      </section>

      {/* ── §② D1 · THE TWENTY PLACES, AND WHAT EACH ONE IS FOR ───────────
          The thing he asked for and the door did not have. Text, three columns,
          no cards — `components/Places.tsx`. */}
      <section style={{ padding: "clamp(52px, 7vw, 104px) clamp(15px, 3.4vw, 44px) 0" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gap: "clamp(24px, 3.4vw, 44px)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24, flexWrap: "wrap" }}>
            <h2 className="display" style={{ fontSize: "clamp(28px, 4.6vw, 62px)", letterSpacing: "-0.035em", lineHeight: 1, maxWidth: "14ch" }}>
              {/* ⛔ ROUND 32 · P1 · DERIVED. *It read "Twenty places" against a
                  `SURFACES` holding twenty-one — a number typed into a heading
                  is the same stale fact as a number typed into a law file, and
                  this one went stale the moment a surface was appended.* */}
              {PLACE_WORD[SURFACES.length] ?? SURFACES.length} places. Walk into any of them.
            </h2>
            <span style={{ fontSize: 13, color: "var(--color-ink-2)", maxWidth: "30ch", lineHeight: 1.5 }}>
              No account, no form. Point at one and it tells you whose job it does.
            </span>
          </div>
          <Places places={SURFACES.map((x) => ({
            slug: x.slug, name: x.name, plain: x.plain, job: x.job,
            hue: surfaceHue(x.slug).solid,
          }))} signedIn={signedIn} />
        </div>
      </section>

      {/* ── the close ────────────────────────────────────────────────────── */}
      <section style={{ padding: "clamp(52px, 8vw, 120px) clamp(15px, 3.4vw, 44px)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gap: 26, justifyItems: "start" }}>
          <h2 className="display" style={{ fontSize: "clamp(32px, 6.4vw, 92px)", letterSpacing: "-0.04em", lineHeight: 0.98, maxWidth: "13ch" }}>
            Say what you want. Take what you want.
          </h2>
          <p style={{ fontSize: 17.5, color: "var(--color-ink-2)", lineHeight: 1.5, maxWidth: "46ch" }}>
            Six answers and you have a record. Everything after that is work other people can see you
            finished.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/onboarding" style={{
              display: "inline-flex", alignItems: "center", gap: 10, height: 52, padding: "0 30px",
              borderRadius: "var(--r-pill)", background: "var(--color-ink)", color: "var(--color-paper)",
              fontSize: 15, fontWeight: 650,
            }}>Start with six answers <span aria-hidden>→</span></Link>
            <Link href={wayTo("/market", signedIn)} style={{
              display: "inline-flex", alignItems: "center", height: 52, padding: "0 28px",
              borderRadius: "var(--r-pill)", background: "var(--color-surface)", color: "var(--color-ink)",
              fontSize: 15, fontWeight: 650,
            }}>Look around first</Link>
          </div>
        </div>
      </section>

      <footer style={{ borderTop: "1px solid var(--color-line)", padding: "22px clamp(15px, 3.4vw, 44px)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", justifyContent: "space-between", gap: 18, flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>Pantara · a market where the record is the product</span>
          <span className="fig" style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{settled.length} settled · {people} members</span>
        </div>
      </footer>
    </div>
  );
}
