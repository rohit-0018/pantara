"use client";
import * as React from "react";
import { postBrick } from "@/server/acts/postBrick";
import { startCut } from "@/server/acts/startCut";
import { correctCut } from "@/server/acts/correctCut";
import { teachTheLibrary } from "@/server/acts/teachTheLibrary";
import { agreeCut } from "@/server/acts/agreeCut";
import { ActBtn } from "./ActBtn";
import type { SavedCut } from "@/lib/db/cuts";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { CutPlan } from "./CutPlan";
import { Label, Btn, Chip, DomainMark, Money } from "./prim";
import { DOMAIN_HUE } from "@/lib/palette";
import { TIMING_LABEL, ASSET_LABEL } from "@/lib/types";

/* ⛔ ROUND 28 · L1 · THE EIGHT, IN THE ORDER `types.ts` DECLARES THEM. *Not
   sorted by what this member takes — a list that reorders itself is a list a
   member has to re-read every time.* **The declared ones are marked instead.** */
const KINDS = Object.keys(ASSET_LABEL) as AssetKind[];
import type { DraftBlock, DraftBrick, PaymentTiming, AssetKind } from "@/lib/types";
import { gbp } from "@/lib/fmt";

/* ─── §AE1/§AE3 · THE PLACE WHERE WORK IS MADE ───────────────────────────────

   REFERENCE: Zapier, "Create a new action" (refero screen 37c85124, image
   OPENED). It is the furthest thing in the library from what this product looks
   like — a build-and-configure page rather than a chat, and Pantara has none.

   Taken, in its order:
     · a TINTED GENERATION BAND at the top holding one heavy-bordered prompt
       field, with its own Generate control sitting INSIDE the field's bottom
       edge rather than beneath it;
     · a line under it that says what came back and offers to build all of it;
     · a ROW OF CANDIDATE CARDS, where the chosen one wears a heavy outline and
       a FILLED button while the others wear an outlined one;
     · then, on plain ground, STACKED CONFIGURATION SECTIONS divided by
       hairlines: a table with per-row controls, key/value rows with a `+`,
       quiet info callouts, and a Save at the foot with the draft's state
       written beside it in small grey type.

   NOT taken: its lime band, its indigo, its chrome. The band is the chosen
   field's own `room` colour, every radius is a platform token, and the type is
   Pantara's three faces.

   MOTION: the configuration below re-flows when the cut changes, so the section
   is keyed on the choice and cross-fades — Motion's AnimatePresence with a
   height/opacity pair, the same pattern `ActBtn` already uses in this product
   and documented at motion://docs/react/react-animate-presence. AT REST the
   first cut's configuration is fully rendered in the served markup.          */

const TIMINGS: PaymentTiming[] = ["on-signing", "on-delivery", "on-confirmation", "on-schedule"];

export interface PriceNote { gbp: number; n: number; thin: boolean; from: string[] }

/* ─── ROUND 40 · N1 · THE STUDIO A MEMBER WHO HAS ASKED NOTHING MEETS ──────

   > # ⛔ **"Genuinely empty — just the ask box"** — *his words, 2026-09-25.*

   ⛑ **THE CHROME IS WHOLE AND THE BODY IS HONEST**, which is the opened
   FlutterFlow reference exactly: *title, explanation and the single action keep
   their places; the statement of absence sits in the body.* **Nothing is
   invented to fill the space** — the adidas empty bag, opened the same day, is
   the other half of that: it does not apologise and it does not suggest.

   ⛔ **THE ONE THING THAT WOULD START IT IS THE BOX ITSELF**, so there is no
   second control. *A "see an example" link would put the borrowed trade back on
   the page one press away, which is the fault wearing a hyperlink.*          */
function AskOnly({ ask, setAsk, cutting, recut, refused, hue }: {
  ask: string; setAsk: (v: string) => void; cutting: boolean;
  recut: () => void | Promise<void>; refused: string | null;
  hue: { room: string; deep: string; solid: string };
}) {
  return (
    <div style={{ display: "grid", gap: 0 }} data-objective="" data-asked="nothing">
      <section style={{
        background: hue.room, borderRadius: "var(--r-room)", padding: "40px clamp(20px, 4vw, 52px) 34px",
        display: "grid", gap: 24,
      }}>
        <div style={{ display: "grid", gap: 10, justifyItems: "center", textAlign: "center" }}>
          <h1 style={{
            fontFamily: "var(--font-display)", fontSize: "clamp(32px, 4.6vw, 52px)",
            letterSpacing: "-0.04em", lineHeight: 1.02, margin: 0, color: hue.deep,
          }}>Make the work</h1>
          <p style={{ fontSize: 15, color: `color-mix(in srgb, ${hue.deep} 74%, ${hue.room})`, margin: 0, maxWidth: "56ch", lineHeight: 1.5 }}>
            Describe what you need. It comes back as priced jobs, in the order they have to happen.
          </p>
        </div>

        <div style={{
          background: "var(--color-surface)", borderRadius: "var(--r-card)",
          outline: "2px solid var(--color-ink)", outlineOffset: -2,
          padding: "16px 18px 12px", display: "grid", gap: 10, maxWidth: 780, width: "100%", justifySelf: "center",
        }}>
          <label htmlFor="mk-ask" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
            What do you need done?
          </label>
          {/* ⛔ NO PLACEHOLDER SENTENCE. *A greyed example is still a trade
              somebody else wrote up, sitting in his box — and the whole point of
              the ruling is that nothing there is anybody else's.* */}
          <textarea id="mk-ask" value={ask} onChange={(e) => setAsk(e.target.value)} rows={3}
            style={{
              width: "100%", resize: "vertical", minHeight: 74, border: 0, outline: "none", padding: 0,
              background: "transparent", fontSize: 15, lineHeight: 1.5, color: "var(--color-ink)", fontFamily: "inherit",
            }} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11.5, color: "var(--color-ink-3)" }}>
              <span aria-hidden style={{ width: 7, height: 7, borderRadius: 2, background: "var(--color-brand)" }} />
              Pantara Analyst · 3 credits a cut
            </span>
            <Btn tone="solid" size="sm" onClick={recut} disabled={cutting || ask.trim().length < 8}>
              {cutting ? "Cutting…" : "Cut it into jobs"}
            </Btn>
          </div>
          {refused && (
            <span style={{ fontSize: 12.5, color: "var(--color-disputed-deep)", lineHeight: 1.45 }}>{refused}</span>
          )}
        </div>

        {/* ⛒ THE BODY SAYS WHAT IS TRUE AND STOPS. *One quiet line, and then
            the page ends — the adidas bag's wide expanse rather than a shelf of
            somebody else's work.* */}
        <p style={{
          fontSize: 13.5, color: `color-mix(in srgb, ${hue.deep} 64%, ${hue.room})`,
          margin: 0, maxWidth: "52ch", justifySelf: "center", textAlign: "center", lineHeight: 1.55,
        }}>
          You have not cut anything yet. Nothing appears below until you describe something — and
          nothing is posted until you say so.
        </p>
      </section>
    </div>
  );
}

export function MakeDesk({
  shapes, prices, objective, typed = false, saved = null, refusals, allowance, hue, accepts,
  asked = [],
}: {
  /** ⛔ ROUND 36 · N6 · what members asked the cutter for and did not get, with
   *  no handle attached. See `lib/db/asked.ts` for why there is none. */
  asked?: { body: string; times: number; at: number }[];
  /* ⛔ ROUND 28 · L1 · WHAT THIS MEMBER SAYS THEY TAKE, FROM THE RECORD. *It
     pre-selects; it does not gate. `accept.ts` says so itself and it is the
     only way a brand-new member posts anything but cash.* */
  accepts: string[];
  shapes: DraftBlock[];
  /** typeCode → what the record says it settles at */
  prices: Record<string, PriceNote>;
  objective: string;
  /** ⛔ ROUND 24 · H1 · whether `objective` is the MEMBER's sentence or the
   *  Workshop's worked example. The surface may not present one as the other. */
  typed?: boolean;
  /** ⛔ ROUND 24 · H3 · THE CONVERSATION, WHERE THERE IS ONE. *A cut nobody kept
   *  is a preview; a cut with an id has turns, corrections applied, and it is
   *  still there tomorrow.* */
  saved?: SavedCut | null;
  refusals: { rule: string; why: string; clears: string; href?: string }[];
  allowance: { used: number; limit: number; atLimit: boolean };
  /** The surface's own colour. The band is the workshop's, not the field's —
      otherwise this page reads as another view of the market. */
  hue: { solid: string; room: string; deep: string };
}) {
  const reduced = useReducedMotion();
  const router = useRouter();
  /* ⛔ ROUND 40 · N1 · THE BOX STARTS EMPTY WHEN NOBODY HAS TYPED.
     *It was `useState(objective)`, and with no `?ask=` in the address the page
     handed it `WORKED_EXAMPLE` — so a member who joined thirty seconds ago
     found "I want to launch a settlement layer for physical commodity delivery
     on mainnet in twelve weeks" already in their own box.* **He never typed
     it.** ⚑ *`typed` has been a prop since round 24; it was only ever used to
     change a button's label.* */
  const [ask, setAsk] = React.useState(typed ? objective : "");
  /* ⛔ EVERY HOOK RUNS WHETHER OR NOT THERE IS A CUT. *A refusal is a state of
     this surface, not a different component, and an early return above a hook
     is the one thing React will not have.* */
  /* ⛔ ROUND 36 · N3 · WHAT THE POST ACTUALLY MADE, SO THE PILL CAN SAY IT.
     *It said "as one block" whether or not one existed.* */
  const [project, setProject] = React.useState<string | null>(null);
  const [pick, setPick] = React.useState(shapes[2]?.id ?? shapes[0]?.id ?? "");
  const [rows, setRows] = React.useState<Record<string, DraftBrick[]>>(
    () => Object.fromEntries(shapes.map((s) => [s.id, s.bricks])));
  /* ⛔ ROUND 23 · G5 · THIS WAS `setPosted(true)` — A BOOLEAN — ON THE CENTRAL
     ACT OF THE ENTIRE PRODUCT. *Driven for the brief: pressing it left
     `localStorage` at zero keys, the desk collapsed into a green pill, and
     after a reload the pill was gone.* **Nothing was written, nothing reached
     the market, nobody was told.** */
  const [posted, setPosted] = React.useState(false);
  const [codes, setCodes] = React.useState<string[]>([]);
  const [posting, setPosting] = React.useState(false);
  /* ⛔ ROUND 28 · L1 · the member's first declared kind opens the control, and
     `accepts` always holds at least `cash`. */
  const [kind, setKind] = React.useState<AssetKind>((accepts[0] ?? "cash") as AssetKind);
  const [cutting, setCutting] = React.useState(false);
  const [refused, setRefused] = React.useState<string | null>(null);
  /* ⛔ ROUND THREE B1 · THE TAB'S PRIMARY BUTTON WAS A NO-OP FROM THE DEFAULT
     VIEW. Replace the objective and press "Cut it into jobs":
     `JSON.stringify(before) === JSON.stringify(after)` → TRUE on the nine rows.
     The handler rewrote only `rows.one` and the default pick is `shapes[2]`, so
     the member changed what they wanted, pressed the button, watched nothing
     move, and got "Cut once." for it.

     ⛔ ROUND 24 · H1 · AND THE FIX ROUND THREE COULD NOT MAKE: THE CUT IS A
     NAVIGATION NOW. *Round three was right that a client must not invent nine
     jobs from a sentence, and wrong about what followed from it — it concluded
     the button should say what it did, when what it should do is send the
     sentence to the thing that cuts.* `shapes()` runs on the server and reads
     the record; this puts the member's words where it can see them.

     ⚑ AND IT SURVIVES A RELOAD, WHICH IS THE HALF A `useState` COULD NEVER DO.
     The sentence is in the address, so a refresh, a back button and a pasted
     link all return the same cut. */
  /* ⛔ ROUND 24 · H3 · THE CUT IS AN ACT NOW, AND IT LANDS ON A ROW. *`H1` made
     it a navigation so the sentence reached the server and survived a reload;
     that got the words there and kept nothing a member SAID about them.*
     **A conversation that ends in a commitment must be a record**, so the press
     writes one and the address carries its id.
     ⚑ AND `?ask=` STILL READS — a preview a link can carry, which is what the
     Workshop opens on before anybody has kept anything. */
  const recut = async () => {
    setCutting(true); setRefused(null);
    const out = await startCut(ask.trim()).catch(() => null);
    setCutting(false);
    if (!out || !out.ok) { setRefused(out?.says ?? "The record could not be reached — nothing was cut."); return; }
    router.push(out.href ?? `/make?ask=${encodeURIComponent(ask.trim())}`);
  };
  /* ⛔ THE BUTTON IS DEAD WHEN THERE IS NOTHING TO CUT, and "nothing to cut" is
     now a comparison against what the SERVER cut, not against a remembered
     press. One fact, one home. */
  const changed = ask.trim() !== objective.trim();

  /* how many jobs deep the longest dependency chain runs, computed from the
     draft's own `dependsOn` so that dropping a row can shorten it */
  const chainOf = (rs: DraftBrick[]): number => {
    const by = new Map(rs.map((r) => [r.seq, r]));
    const seen = new Map<number, number>();
    const depth = (seq: number): number => {
      if (seen.has(seq)) return seen.get(seq)!;
      const r = by.get(seq);
      const d = !r || !r.dependsOn.length ? 1
        : 1 + Math.max(...r.dependsOn.map((x) => (by.has(x) ? depth(x) : 0)));
      seen.set(seq, d);
      return d;
    };
    return rs.length ? Math.max(...rs.map((r) => depth(r.seq))) : 0;
  };

  /* ─── ⛔ ROUND 40 · N1 · A MEMBER WHO HAS ASKED NOTHING SEES THE ASK BOX ───

      > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "Genuinely empty — just the ask box".**
      > *He was offered a labelling option and took the cause instead.*

      ⛔ **WHAT WAS HERE INSTEAD:** *a member who joined at the front door
      thirty seconds earlier opened the Studio on a trade they had never
      described, cut three ways, priced, with one option marked* **"Building
      this"** *in the present tense.* **Two different brand-new accounts read
      that block byte-identical.** *`WORKED_EXAMPLE` was the objective whenever
      the address carried no `?ask=`, and round 24's comment says so in its own
      words — "the sentence the Workshop opens on when nobody has typed one".*
      ⛑ **That was written when a blank surface was the fault. His ruling is
      that a borrowed one is worse.**

      REFERENCE · **FlutterFlow, a section with nothing in it**
      `refero.design/pages/22c5d90d-1a1d-4a0c-8f27-590b1d4a971d`
      *(image opened 2026-09-25 · Empty State)* — **the chrome stays whole: the
      title, its explanatory lines and its single action all keep their places,
      and the BODY carries the statement of absence.** *Which is his ruling in
      a layout: the box keeps its place and its explanation, and nothing is
      invented to fill the space below it.*

      ⚑ **THE EARLY RETURN IS BEFORE EVERY DERIVATION AND AFTER EVERY HOOK** —
      *`shape` is `shapes[0]` and the page passes NO shapes when nobody has
      asked, so anything computed below would throw.* **Nothing is cut, nothing
      is priced, and no credit is spent on a sentence the member did not
      write.**                                                              */
  if (!typed) return <AskOnly ask={ask} setAsk={setAsk} cutting={cutting} recut={recut} refused={refused} hue={hue} />;

  /* how many rows a block cut has — the figure the worked-example row quotes,
     derived from the cut rather than typed. */
  const other = shapes.find((x) => x.cut !== "one")?.bricks.length ?? 0;
  const shape = shapes.find((s) => s.id === pick) ?? shapes[0];
  const isOne = shape.cut === "one";
  const draft = rows[pick];
  /* the live draft for the CHOSEN cut, and its week figure by the same ratio the
     cards use — one arithmetic, read in two places, never re-derived */
  const chosen = rows[pick] ?? shape.bricks;
  /* ⛔ ROUND 20 · W5 · NULL IS AN ANSWER. A thin record states no duration,
     the same way `priced` states no price under three comparables — so this
     scales a figure when there is one and passes the refusal through when
     there is not. */
  const chosenWeeks = shape.weeks === null ? null : Math.max(chosen.length ? 1 : 0,
    Math.round(shape.weeks * (shape.bricks.length ? chosen.length / shape.bricks.length : 0)));
  const isBlock = shape.cut !== "one";
  /* ⛔ ROUND THREE N2 · A REFUSAL RENDERED AND NEVER ENFORCED, BESIDE AN ENABLED
     BUTTON. `blocked` was the ONLY thing that disabled Post, and the overdue
     rule gated nothing, ever: select "One brick" and the page showed
     "3 overdue. … A block commits several people at once; it cannot be opened on
     top of a backlog." with `Post the brick` ENABLED directly below it — and the
     refusal's own reasoning is about BLOCKS while the selected cut is one brick,
     so it was displayed on a cut it does not describe.

     Standing rule 7: a wall is a condition on the READ, not a caption over a
     read that already happened. This was a caption over a WRITE, which is worse
     — the member is told the rule and then invited to break it.

     Either the refusals gate the act or they are decoration. They gate it, and
     they only show on the cut they are about: a rule about opening a block is
     not a rule about posting one job. */
  const blockRules = isBlock ? refusals : [];
  const blocked = isBlock && (allowance.atLimit || blockRules.length > 0);
  const thin = draft.filter((r) => r.gap || prices[r.typeCode]?.thin);
  const total = draft.reduce((t, r) => t + r.openingPrice, 0);
  const upfront = draft.reduce((t, r) => t + Math.round(r.openingPrice * (r.upfront ?? 0)), 0);

  const setRow = (seq: number, patch: Partial<DraftBrick>) =>
    setRows((m) => ({ ...m, [pick]: m[pick].map((r) => (r.seq === seq ? { ...r, ...patch } : r)) }));
  const dropRow = (seq: number) =>
    setRows((m) => ({
      ...m,
      [pick]: m[pick].filter((r) => r.seq !== seq).map((r) => ({ ...r, dependsOn: r.dependsOn.filter((d) => d !== seq) })),
    }));

  return (
    /* ⛔ ROUND 24 · H1 · THE SENTENCE THIS CUT CAME FROM, AS AN ATTRIBUTE.
       `npm run cut` asserts the block's own `objective` is the member's words
       after a reload, and round 23 paid twice for reading a page's PROSE for a
       fact the element already knew. */
    <div style={{ display: "grid", gap: 0 }} data-objective={shape.objective}>

      {/* ── the generation band ───────────────────────────────────────────── */}
      <section style={{
        background: hue.room, borderRadius: "var(--r-room)", padding: "40px clamp(20px, 4vw, 52px) 34px",
        display: "grid", gap: 24,
      }}>
        <div style={{ display: "grid", gap: 10, justifyItems: "center", textAlign: "center" }}>
          <h1 style={{
            fontFamily: "var(--font-display)", fontSize: "clamp(32px, 4.6vw, 52px)",
            letterSpacing: "-0.04em", lineHeight: 1.02, margin: 0, color: hue.deep,
          }}>Make the work</h1>
          <p style={{ fontSize: 15, color: `color-mix(in srgb, ${hue.deep} 74%, ${hue.room})`, margin: 0, maxWidth: "56ch", lineHeight: 1.5 }}>
            {/* ⛔ ROUND 14 · S3 · THIS SAID THE SAME TWO THINGS THE CAPTION
                UNDER THE INPUT SAYS, 200px APART. "prices each one from what
                the same type has settled at" against "Every price below is a
                median of settled jobs of the same type"; "You change what you
                like and post it" against "Change the sentence to cut it again.
                Nothing here is posted until you say so." Thirty-one words and
                forty, on a tab measuring 242 above the fold. The heading says
                what you do; the caption under the thing you press says the
                rules. */}
            Describe what you need. It comes back as priced jobs, in the order they have to happen.
          </p>
        </div>

        {/* the prompt field, with its control inside its own bottom edge */}
        <div style={{
          background: "var(--color-surface)", borderRadius: "var(--r-card)",
          outline: "2px solid var(--color-ink)", outlineOffset: -2,
          padding: "16px 18px 12px", display: "grid", gap: 10, maxWidth: 780, width: "100%", justifySelf: "center",
        }}>
          <label htmlFor="mk-ask" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
            What do you need done?
          </label>
          <textarea id="mk-ask" value={ask} onChange={(e) => setAsk(e.target.value)} rows={3}
            style={{
              width: "100%", resize: "vertical", minHeight: 74, border: 0, outline: "none", padding: 0,
              background: "transparent", fontSize: 15, lineHeight: 1.5, color: "var(--color-ink)", fontFamily: "inherit",
            }} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11.5, color: "var(--color-ink-3)" }}>
              <span aria-hidden style={{ width: 7, height: 7, borderRadius: 2, background: "var(--color-brand)" }} />
              Pantara Analyst · 3 credits a cut
            </span>
            <Btn tone="solid" size="sm" onClick={recut} disabled={cutting || ask.trim().length < 8 || !changed}>
              {cutting ? "Cutting…" : typed ? "Cut it again" : "Cut it into jobs"}
            </Btn>
          </div>

          {/* ⛔ ROUND 24 · H2 · EVERY CUT NAMES THE PATH THAT PRODUCED IT.
              *His ruling, first consequence, and it is on every cut always: a
              member is entitled to know whether the jobs in front of them came
              from a written-up trade or from a guess.*

              ⛔ AND THIS REPLACES `H1`'s WORKED-EXAMPLE ROW RATHER THAN SITTING
              BESIDE IT. *`INVENTED.md` said so when that row was written: the
              day the split follows the sentence, a product still calling it an
              example is the stale refusal `ROUND-15` calls the sharpest fault
              of all — found by nothing, because everything about it reads as
              rigour.* **Same place, same shape, a true sentence.**

              ── THE PLACE · `notes/cut-sources.md` ② ──────────────────────────
              Refero `355bf55f` (Jace AI), image opened: the helper row directly
              under the field, its own quiet fill, a mono mark left of the words.
              `notes/cut-sources.md` ③ is why it is mono and not a coloured band. */}
          {shape && (
            <span className="mk-example" data-path={shape.path}>
              <b className="fig">{shape.path}</b>
              <i>
                {shape.path === "template"
                  ? <>Cut from a trade somebody wrote up, not from a guess. <b className="fig">{Math.round(shape.confidence * 100)}%</b> confident it is that trade — <span className="fig">{shape.from}</span>.</>
                  : <>Cut by <span className="fig">{shape.from}</span>, which is a machine. <b className="fig">{Math.round(shape.confidence * 100)}%</b> confident — and every price below still comes from settled jobs, never from it.</>}
              </i>
            </span>
          )}

          {/* ⛔ ROUND 24 · H3 · THE BACK AND FORTH, AND IT IS IN THE FIELD'S OWN
              CARD BECAUSE IT IS THE SAME CONVERSATION. *Contra's review screen —
              `notes/cut-sources.md` H3 ② — offers the correction AT the thing
              being corrected rather than in a revision mode, and this is that
              said in words: the sentence box sits with the cut it changes.*
              ⚑ **AND THE TURNS ARE KEPT, INCLUDING THE ONES THAT CHANGED
              NOTHING** — a correction the grammar could not read is the
              sentence that would have become a template. */}
          {saved && !saved.agreedAt && (
            <span className="mk-talk">
              {saved.turns.length > 0 && (
                <span className="mk-turns">
                  {saved.turns.slice(-4).map((t, i) => (
                    <i key={`${t.at}-${i}`} data-changed={t.changed ? "" : undefined}>
                      <b>{t.body}</b>
                      {t.changed ? <em>{t.changed}</em> : <em>nothing changed</em>}
                    </i>
                  ))}
                </span>
              )}
              <ActBtn kind="asks" size="sm" label="Change something"
                placeholder="Drop the third · this is two jobs not one · I will not pay more than £20k for the second"
                ask="Three changes are understood: drop a job, split one in two, or say what you will pay for one. Name which job by its place."
                done="Changed"
                act={correctCut.bind(null, saved.id)} />
            </span>
          )}
          {/* ─── ⛔ ROUND 36 · N6 · AND THE CONVERSATION CAN BECOME A TRADE ────
              **His ruling, carried in `0013_cuts.sql` since round 24: "A
              template is a row, not a file. Operators write them up, they grow
              with the record."** *`templates.source` has held `platform` on
              every row since the day it was created, and `refreshTemplates`
              was exported and called by nobody.*
              ⚑ **IT SITS WITH THE CUT RATHER THAN ON A SETTINGS PAGE**, for
              the same reason the correction box does: the decision is about
              THIS conversation, and everything the row needs — the terms, the
              jobs, the domain, the title — is already in it. *There is no form
              and there is no operator role; `templates.source` says a handle is
              enough.* */}
          {saved && (
            <span className="mk-teach">
              {/* ⛔ IT ASKS WHICH SENTENCE THIS ANSWERS, AND THAT IS THE
                  WHOLE FLYWHEEL. *A member whose own sentence was refused has
                  no cut to write up — so they build the nearest trade the
                  library does hold and teach it under THEIR words. Left empty
                  it is the sentence that made the cut, which is the ordinary
                  case and the reason this is a placeholder and not a
                  requirement.* */}
              <ActBtn kind="asks" size="sm" label="Teach the library"
                placeholder="the sentence this answers — leave it as it is to use your own"
                ask="This writes the cut up as a trade under your name, so the next member who asks for that gets these jobs instead of a refusal. It carries a lower confidence than Pantara's own until it has been used."
                done="Written up"
                act={teachTheLibrary.bind(null, saved.id)} />
              {asked.length > 0 && (
                <span className="mk-asked">
                  {/* ⛔ WHAT THE LIBRARY IS MISSING, ACROSS EVERYBODY'S CUTS AND
                      WITH NOBODY'S NAME ON IT. *`cut_turns` was built for this
                      — "the sentence that would have become a template" — and
                      until now nothing read a refused turn outside the one cut
                      that owned it.* **`db/asked.ts` states the privacy
                      decision and selects no member to make it true.** */}
                  <em>Asked for and refused, across everybody&rsquo;s drafts</em>
                  {asked.slice(0, 5).map((a, i) => (
                    <i key={`${a.at}-${i}`}>
                      <b>{a.body}</b>
                      {a.times > 1 && <s>{a.times} people</s>}
                    </i>
                  ))}
                </span>
              )}
            </span>
          )}
        </div>
        {/* ⛔ a 66% mix of `deep` toward the room is 3.9:1 — the same "quieter
            ink by mixing toward the ground" reflex found on five other surfaces
            this round, and it fails for the same reason. On a coloured room the
            hierarchy is size and weight; the ink is `deep`. */}
        <p style={{ fontSize: 13, color: hue.deep, margin: 0, textAlign: "center" }}>
          {/* ⛔ ROUND 24 · H1 · WHAT IS LEFT HERE IS THE MONEY RULE AND NOTHING
              ELSE. *What the cut did and did not do moved into the row under
              the field, where the thing it is about is.* Round sixteen's
              ordering rule, applied to a caveat. */}
          Nothing is posted until you say so. A price is the median of settled jobs of the same type, and under three settlements the row carries none.
        </p>

        {/* ── the three cuts ───────────────────────────────────────────────── */}
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
            <span style={{ fontSize: 15, fontWeight: 600, color: hue.deep }}>
              Three ways to cut it. The difference is who carries it and how long it takes.
            </span>
          </div>
          <div className="mk-cuts" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
            {/* ⛔ ROUND THREE N1 · THE THREE CUT CARDS FROZE WHILE THE DRAFT
                MOVED UNDER THEM. `s.bricks.length`, `s.weeks`, `s.width` and
                `s.gbp` all came off the server `shapes` prop and were never
                re-derived from `rows`. Remove three jobs from "run wide" and,
                measured:

                  tiles   Total £281,000 · 9 jobs  →  Total £181,100 · 6 jobs
                  cards   still "9 · 9 weeks · 3 at once · £281,000"
                  button  "Post the block · 6 jobs"

                THE SELECTED CARD — the one whose ring says "Building this" —
                stated four figures and three of them were wrong, two hundred
                pixels above a button stating the right one. A card that
                describes a draft has to read the draft. `Chain` had the same
                fault, reading `shape.depth` rather than the draft's. */}
            {shapes.map((s) => {
              const on = s.id === pick;
              /* the live draft for this shape, not the shape it started as */
              const live = rows[s.id] ?? s.bricks;
              const liveGbp = live.reduce((t, r) => t + r.openingPrice, 0);
              /* the chain is the longest run of dependencies left in the draft,
                 walked rather than stored — a removed job shortens it */
              const liveDepth = chainOf(live);
              /* weeks and width scale with what is actually left: a cut that has
                 lost a third of its jobs does not still take nine weeks */
              const ratio = s.bricks.length ? live.length / s.bricks.length : 0;
              const liveWeeks = s.weeks === null ? null : Math.max(live.length ? 1 : 0, Math.round(s.weeks * ratio));
              const liveWidth = Math.max(live.length ? 1 : 0, Math.min(s.width, live.length));
              return (
                /* ⛔ ROUND 14 · S3 · THE CHOSEN CUT IS A CARD; THE OTHER TWO ARE
                   COLUMNS. Three equally-filled boxes side by side make the
                   choice look like it has already been made three times. The
                   one you picked keeps its ground and its 2px ink outline; the
                   alternatives are a hairline and air, which is what an
                   alternative is. Same pattern as the inbox threads and the
                   way-tiles: the selected thing is the only thing that needs a
                   ground to stand out. */
                <button key={s.id} type="button" onClick={() => setPick(s.id)} className="mk-cut" style={{
                  textAlign: "left", background: on ? "var(--color-surface)" : "transparent", borderRadius: "var(--r-card)",
                  padding: "18px 18px 16px", display: "grid", gap: 11, alignContent: "start",
                  outline: on ? "2px solid var(--color-ink)" : "1px solid var(--color-line)", outlineOffset: -1,
                  cursor: "pointer", minHeight: 210,
                }}>
                  <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <span style={{ fontSize: 15, fontWeight: 650, letterSpacing: "-0.02em" }}>{s.name}</span>
                    <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{live.length}</span>
                  </span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{s.headline}</span>
                  {/* the shape of the cut, drawn: one column per rank */}
                  <CutGlyph b={{ ...s, bricks: live }} hue={hue.solid} />
                  <span style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 11.5, color: "var(--color-ink-3)" }}>
                    <span><span className="fig" style={{ fontWeight: 650, color: "var(--color-ink)" }}>{liveWeeks}</span> weeks</span>
                    <span><span className="fig" style={{ fontWeight: 650, color: "var(--color-ink)" }}>{liveWidth}</span> at once</span>
                    <span className="fig" style={{ fontWeight: 650, color: "var(--color-ink)" }}>{gbp(liveGbp)}</span>
                    {live.length !== s.bricks.length && (
                      <span style={{ fontSize: 11.5 }}>was {s.bricks.length}</span>
                    )}
                  </span>
                  <span style={{
                    marginTop: 2, display: "inline-flex", alignItems: "center", justifyContent: "center", height: 34,
                    borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: 650,
                    background: on ? "var(--color-ink)" : "var(--color-sunk)",
                    color: on ? "var(--color-paper)" : "var(--color-ink-2)",
                  }}>{on ? "Building this" : "Build this"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ⛔ 9V V-F3 · THE SHAPE, MORPHED — AND IT SITS OUTSIDE THE
          `AnimatePresence` BELOW ON PURPOSE. That block is `mode="wait"` keyed
          on the cut, so everything inside it UNMOUNTS when the cut changes —
          which is right for a section that is genuinely replaced, and fatal for
          a shared-layout animation, whose whole mechanism is that the tile in
          column four IS the tile that arrives in column two. Inside, the nine
          jobs would be destroyed and rebuilt; outside, they travel. */}
      <section style={{ paddingTop: 28 }}>
        <CutPlan bricks={chosen} hue={hue.solid} weeks={chosenWeeks} />
      </section>

      {/* ── the configuration, on plain ground ───────────────────────────── */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.section
          key={pick}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          style={{ display: "grid", gap: 0, paddingTop: 34 }}
        >
          <Head title={shape.name} note={shape.tradeoff} />

          {blocked && (
            <Callout tone="delivered">
              {/* ⛔ B3 · "Running 2 of 1 blocks." `ME` is standard, the cap is 1,
                  and she owns two — so the phrasing asserted an impossible
                  ratio. Over the cap is a real state and it has its own
                  sentence; "2 of 1" is not a sentence. */}
              <strong style={{ fontWeight: 650 }}>
                {allowance.limit !== Infinity && allowance.used > allowance.limit
                  ? `You are running ${allowance.used} blocks and your plan allows ${allowance.limit}.`
                  : `You are running ${allowance.used} of ${allowance.limit === Infinity ? "no cap" : allowance.limit} blocks.`}
              </strong>{" "}
              A block holds several people&rsquo;s work in an order, so the number you may run at once is capped.
              <Link href="/premium" className="hoverable" style={{ fontWeight: 650, textDecoration: "underline" }}>See the plans</Link>.
            </Callout>
          )}

          {blockRules.map((r) => (
            <Callout key={r.rule} tone="disputed">
              <strong style={{ fontWeight: 650 }}>{r.rule}.</strong> {r.why}{" "}
              {r.href ? <Link href={r.href} className="hoverable" style={{ fontWeight: 650, textDecoration: "underline" }}>{r.clears}</Link> : r.clears}.
            </Callout>
          ))}
          {/* ⛔ B4 · A PROMISE WITH NO CONTROL. "You can still post any of these
              jobs one at a time as solo bricks" — measured, ZERO controls on the
              page matched /solo|one at a time|separately/, and `Post the block`
              was disabled with `cursor: not-allowed`. The escape route the tab
              promises is now the control it promises, on the cut that is
              refused, and it does the thing the sentence describes: switches to
              the one-brick cut, which is not capped. */}
          {blocked && !isOne && (
            <Callout tone="delivered">
              <strong style={{ fontWeight: 650 }}>There is a way through.</strong>{" "}
              A single job is not a block and is not capped, so these {draft.length} can go up one at a
              time — you lose the order between them, and that is the whole of what you lose.{" "}
              <button type="button" onClick={() => setPick(shapes.find((x) => x.cut === "one")?.id ?? pick)}
                style={{ fontWeight: 650, textDecoration: "underline", background: "none", color: "inherit", font: "inherit" }}>
                Post them one at a time instead
              </button>.
            </Callout>
          )}

          <Section title="The jobs" note="Each row is one brick. Change the title, take a row out, or set what it is paid in and when.">
            <div style={{ display: "grid" }}>
              <div className="mk-head" style={{
                display: "grid", gridTemplateColumns: "34px minmax(0,1fr) 148px 150px 66px",
                gap: 12, padding: "0 0 9px", alignItems: "end",
              }}>
                <Label>#</Label><Label>Job</Label><Label>Paid</Label><Label>When</Label><Label>Waits on</Label>
              </div>
              {draft.map((r, i) => (
                <Row key={r.seq} r={r} i={i} rows={draft} price={prices[r.typeCode]}
                  onChange={(p) => setRow(r.seq, p)} onDrop={() => dropRow(r.seq)} />
              ))}
            </div>
          </Section>

          <Section title="What it comes to"
            note="A total, and how much of it lands before any work is done.">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px,1fr))", gap: 2, borderRadius: "var(--r-card)", overflow: "hidden" }}>
              {[
                { k: "Total", v: gbp(total), note: `${draft.length} ${draft.length === 1 ? "job" : "jobs"}` },
                { k: "Up front", v: gbp(upfront), note: upfront ? `${Math.round((upfront / (total || 1)) * 100)}% before the work` : "nothing before the work" },
                /* N1 · read the DRAFT, not the shape it started as */
                { k: "Chain", v: String(chainOf(draft)), note: chainOf(draft) === 1 ? "nothing waits" : "jobs end to end" },
                { k: "No price yet", v: String(thin.length), note: thin.length ? "under three settlements" : "every row priced" },
              ].map((x) => (
                <div key={x.k} style={{ background: "var(--color-sunk)", padding: "16px 18px", display: "grid", gap: 3 }}>
                  <Label>{x.k}</Label>
                  <span className="fig" style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.03em" }}>{x.v}</span>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{x.note}</span>
                </div>
              ))}
            </div>
            {thin.length > 0 && (
              <Callout tone="open">
                {thin.length === 1 ? "One row has" : `${thin.length} rows have`} no price, because {thin.length === 1 ? "its" : "their"} type
                has settled under three times. {thin.length === 1 ? "It" : "They"} can still be posted — the market will price {thin.length === 1 ? "it" : "them"} —
                but the total above does not include {thin.length === 1 ? "it" : "them"}.
              </Callout>
            )}
          </Section>

          {/* ─── ⛔ ROUND 28 · L1 · WHAT IT PAYS IN ───────────────────────
              > # ⛔ **`db/jobs.ts:92` STAMPED `kind: "cash"` ON EVERY MEMBER-POSTED ROW, AND THERE ARE EIGHT.**
              > *A member appeared to declare which kinds they accept — and that
              > declaration was `localStorage`, one browser-global key not keyed
              > by member.* **No server act could read it, and `postBrick` is a
              > server act.**
              ⚑ **ALL EIGHT ARE OFFERED AND THE DECLARED ONES ARE PRE-SELECTED.**
              *The declaration is a DEFAULT, not a gate — and a brand-new member
              holds no fixture bricks, so the old derivation gave them cash and
              nothing else, for ever.*
              ⛔ **SINGLE CHOICE THIS ROUND.** *`postBrick` takes one `price` and
              builds a one-part consideration; a multi-kind brick has nowhere to
              put the second figure. Several kinds on one brick is the Studio's
              round.* */}
          <Section title="What it pays in"
            note={accepts.length > 1
              ? "One kind for the whole cut. The dots are what you have said you take."
              : "One kind for the whole cut. Everybody takes money; the rest is what you say you take, on your record."}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {KINDS.map((k) => (
                <button key={k} type="button" onClick={() => setKind(k)} data-on={kind === k ? "" : undefined}
                  className="mk-kind" title={accepts.includes(k) ? "On your list" : "Not on your list — you can still post it"}>
                  {ASSET_LABEL[k]}
                  {accepts.includes(k) && <i aria-hidden className="mk-mine" />}
                </button>
              ))}
            </div>
            {kind !== "cash" && (
              <Callout tone="open">
                Nothing is committed on either side — no escrow exists yet, for any kind including money.
                The brick says so on its own page.
              </Callout>
            )}
          </Section>

          <div style={{
            display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap",
            padding: "24px 0 8px",
          }}>
            {posted ? (
              <span style={{
                display: "inline-flex", alignItems: "center", gap: 9, minHeight: 40, padding: "8px 16px",
                borderRadius: "var(--r-pill)", background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
                fontSize: 13, fontWeight: 650,
              }}>
                {/* ⛔ ROUND 36 · N3 · ONLY WHAT IS TRUE. *`isBlock` is a React
                    variable: it said "as one block" when `agreeCut` had written
                    five independent job rows and no block existed at all. The
                    act returns the project it made, or nothing — and the pill
                    says whichever happened.* */}
                Posted — {codes.length} {codes.length === 1 ? "job" : "jobs"}
                {project ? <> as <span className="fig">{project}</span></> : null}, {gbp(total)} stated
                {codes.length > 0 && <span className="fig" style={{ fontWeight: 700 }}>{codes.slice(0, 4).join(" · ")}{codes.length > 4 ? " …" : ""}</span>}
              </span>
            ) : (
              <Btn tone="brand" size="lg" disabled={blocked || posting}
                onClick={async () => {
                  setPosting(true); setRefused(null);
                  /* ⛔ ROUND 24 · H3 · A KEPT CUT IS AGREED IN ONE ACT, NOT
                     POSTED JOB BY JOB. *`agreeCut` is one transaction: every
                     job and the stamp that closes the conversation, or
                     nothing.* **A partial agreement is not a thing a member
                     can mean** — and the loop below is what an unkept preview
                     still does, because it has no conversation to close. */
                  if (saved && !saved.agreedAt) {
                    /* ⛔ ROUND 36 · N3 · THE CHOICE TRAVELS, AND IT IS `cut` AND NOT `pick`.
                       *Driven: `pick` holds a CARD id — `one`, `seq`, `par` — and the shape
                       is `one`, `sequence`, `parallel`. Passing `pick` type-checked, ran
                       clean, and stored `parallel` on every post but the single-brick one,
                       because the act validates an unknown shape down to its default.*
                       ⛔ **A DEFAULT IS WHAT MADE IT SILENT, WHICH IS ROUND 26'S LESSON IN
                       ANOTHER FILE.** *Only reading the value back off the page caught it.*
                       *It lived in `pick` and died here —
                       `making.ts` calls it "the decision a person is actually making",
                       and the act now stores it on the project.* */
                    const out = await agreeCut(saved.id, shape.cut).catch(() => null);
                    setPosting(false);
                    if (!out || !out.ok) { setRefused(out?.says ?? "The record could not be reached — nothing was agreed."); return; }
                    setCodes(((out.shows as { jobs?: string[] })?.jobs ?? []));
                    setProject(((out.shows as { project?: string })?.project ?? null));
                    setPosted(true);
                    return;
                  }
                  /* ⛔ ONE ACT, ONE JOB — so a block of five is five acts from
                     one press, and the surface reports what landed rather than
                     claiming the set. *A partial post that said "Posted — 5"
                     would be the pill this row exists to delete, wearing a
                     number.* */
                  const made: string[] = [];
                  for (const r of draft) {
                    const out = await postBrick({
                      domain: r.domain, typeCode: r.typeCode, title: r.title,
                      price: r.openingPrice, timing: r.timing, upfront: r.upfront, kind,
                    }).catch(() => null);
                    if (!out || !out.ok) {
                      setRefused(`${out?.says ?? "The record could not be reached."}${made.length ? ` ${made.length} went up: ${made.join(" · ")}.` : " Nothing went up."}`);
                      break;
                    }
                    made.push(String((out.shows as { code: string }).code));
                  }
                  setPosting(false);
                  setCodes(made);
                  if (made.length) setPosted(true);
                }}>
                {posting ? (saved ? "Agreeing…" : "Posting…")
                  : saved && !saved.agreedAt ? `Agree it · ${draft.filter((r) => !r.gap).length} jobs`
                  /* ⛔ ROUND 36 · N3 · THE SAME COUNT AS THE LINE ABOVE. *One
                     filtered gap rows out and one did not, so the two labels
                     said different numbers for the same draft — and the path
                     this one takes now refuses a gap row anyway.* */
                  : isBlock ? `Post the block · ${draft.filter((r) => !r.gap).length} jobs` : "Post the brick"}
              </Btn>
            )}
            {refused && <span className="cmp-refused">{refused}</span>}
            <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
              {posted ? "The price is stated, and nothing is held — money is round 26."
                : blocked ? "Blocked by your plan's limit. The jobs can still go up one at a time."
                : "Not posted. Nothing is visible to anybody until you post it."}
            </span>
          </div>
        </motion.section>
      </AnimatePresence>
    </div>
  );
}

/* ── the cut, drawn as ranks. One column per step in the chain. ─────────── */
function CutGlyph({ b, hue }: { b: DraftBlock; hue: string }) {
  const byRank: number[] = [];
  const bySeq = new Map(b.bricks.map((r) => [r.seq, r]));
  const walk = (seq: number, seen = new Set<number>()): number => {
    const r = bySeq.get(seq);
    if (!r || !r.dependsOn.length || seen.has(seq)) return 0;
    seen.add(seq);
    return 1 + Math.max(...r.dependsOn.map((d) => walk(d, seen)));
  };
  for (const r of b.bricks) { const d = walk(r.seq); byRank[d] = (byRank[d] ?? 0) + 1; }
  const ranks = [...byRank].map((n) => n ?? 0);
  return (
    <span aria-hidden style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 34 }}>
      {ranks.map((n, i) => (
        <span key={i} style={{ display: "grid", gap: 3, alignContent: "end" }}>
          {Array.from({ length: n }).map((_, k) => (
            <span key={k} style={{ width: 13, height: 6, borderRadius: 2, background: hue, opacity: 1 - i * 0.09 }} />
          ))}
        </span>
      ))}
    </span>
  );
}

function Head({ title, note }: { title: string; note: string }) {
  return (
    <div style={{ display: "grid", gap: 7, paddingBottom: 22 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, letterSpacing: "-0.03em", margin: 0 }}>{title}</h2>
      <p style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5, margin: 0, maxWidth: "70ch" }}>{note}</p>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section style={{ display: "grid", gap: 16, padding: "26px 0", borderTop: "1px solid var(--color-line)" }}>
      <div style={{ display: "grid", gap: 5 }}>
        <span style={{ fontSize: 17.5, fontWeight: 650, letterSpacing: "-0.02em" }}>{title}</span>
        {note && <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{note}</span>}
      </div>
      {children}
    </section>
  );
}

function Callout({ tone, children }: { tone: "open" | "delivered" | "disputed"; children: React.ReactNode }) {
  const c = { open: "open", delivered: "delivered", disputed: "disputed" }[tone];
  return (
    /* ⛔ ROUND 14 · S3 · THE GROUND COMES OFF, THE RULE STAYS. Three of these
       stack on `/make` when a block is capped — the plan rule, the overdue
       rule, and the way through — and three tinted boxes in a column read as
       three separate alarms rather than one refusal with its reasons. The 3px
       state rule already carries the tone and is the only thing on it doing
       work; the room was making the rule invisible by surrounding it.
       ⚑ The colour is unchanged and so is the meaning of the colour.
       ⛔ AND IT DOES NOT MOVE `clutterPer100`, WHICH IS THE INSTRUMENT BEING
       LITERAL RATHER THAN WRONG: a `border-left` makes the element a bordered
       box whatever the other three sides do. Every other rule this round is a
       `::before`, which is not a DOM box and is not counted — the two are
       visually identical and the count can tell them apart. Recorded in
       `ROUND-14.md` rather than engineered around, because the alternative is
       choosing an implementation to satisfy a measurement. */
    <p style={{
      padding: "4px 0 4px 14px", margin: "0 0 14px",
      borderLeft: `3px solid var(--color-${c})`,
      fontSize: 13, lineHeight: 1.55, color: "var(--color-ink)", maxWidth: "84ch",
    }}>{children}</p>
  );
}

function Row({ r, i, rows, price, onChange, onDrop }: {
  r: DraftBrick; i: number; rows: DraftBrick[]; price?: PriceNote;
  onChange: (p: Partial<DraftBrick>) => void; onDrop: () => void;
}) {
  const h = DOMAIN_HUE[r.domain];
  const thin = r.gap || price?.thin;
  const waits = r.dependsOn.map((d) => rows.find((x) => x.seq === d)).filter(Boolean) as DraftBrick[];
  return (
    <div className="mk-row" style={{
      display: "grid", gridTemplateColumns: "34px minmax(0,1fr) 148px 150px 66px",
      gap: 12, alignItems: "start", padding: "14px 0", borderTop: "1px solid var(--color-line-2)",
    }}>
      <span style={{ display: "grid", gap: 6, justifyItems: "center" }}>
        <DomainMark id={r.domain} size={26} />
      </span>

      <span style={{ display: "grid", gap: 6, minWidth: 0 }}>
        <input value={r.title} onChange={(e) => onChange({ title: e.target.value })} aria-label={`Job ${i + 1} title`}
          style={{
            width: "100%", border: 0, outline: "none", background: "transparent", padding: 0,
            fontSize: 15, fontWeight: 600, color: "var(--color-ink)", fontFamily: "inherit",
          }} />
        <span style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
          <span className="fig" style={{ fontSize: 11.5, color: h.deep, background: h.room, padding: "2px 7px", borderRadius: "var(--r-pill)" }}>{r.typeCode}</span>
          {thin ? (
            <span style={{ fontSize: 11.5, color: "var(--color-open-deep)" }}>
              {r.gap ? "no registry type fits — flagged as a gap" : `${price?.n ?? 0} settled, too thin to price`}
            </span>
          ) : (
            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
              median of {price?.n} settled · {price?.from.join(" · ")}
            </span>
          )}
          <button type="button" onClick={onDrop} className="mk-drop"
            style={{ fontSize: 11.5, fontWeight: 600, color: "var(--color-ink-3)", background: "transparent", border: 0, padding: 0, cursor: "pointer" }}>
            Take it out
          </button>
        </span>
      </span>

      <span style={{ display: "grid", gap: 5 }}>
        {thin ? (
          <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>No price</span>
        ) : (
          <>
            <Money gbp={r.openingPrice} size={13} />
            <input type="range" min={0} max={0.6} step={0.05} value={r.upfront ?? 0}
              aria-label={`Share of job ${i + 1} paid on signing`}
              onChange={(e) => onChange({ upfront: Number(e.target.value), timing: Number(e.target.value) > 0 ? "on-signing" : "on-confirmation" })}
              style={{ width: "100%", accentColor: "var(--color-brand)" }} />
            {/* ⛔ ROUND THREE N5 · THE LOWEST-CONTRAST STRING IN THE TAB WAS ITS
                DEFAULT STATE. `--color-ink-4` measured 1.99:1 on FOURTEEN copies,
                and "nothing on signing" is what seven of nine rows say ON
                ARRIVAL — it only leaves ink-4 once the member drags the slider.
                So the product's least readable text was what it showed before
                you touched anything, which is precisely what standing rule 1
                protects. And ink-4's own comment says: MARKS, RULES AND
                DISABLED. NEVER TEXT. */}
            <span style={{ fontSize: 11.5, color: (r.upfront ?? 0) > 0 ? "var(--color-brand-hi)" : "var(--color-ink-3)" }}>
              {(r.upfront ?? 0) > 0 ? `${gbp(Math.round(r.openingPrice * (r.upfront ?? 0)))} on signing` : "nothing on signing"}
            </span>
          </>
        )}
      </span>

      <span style={{ display: "grid", gap: 5 }}>
        <select value={r.timing ?? "on-confirmation"} onChange={(e) => onChange({ timing: e.target.value as PaymentTiming })}
          aria-label={`When job ${i + 1} is paid`}
          style={{
            width: "100%", fontSize: 11.5, padding: "6px 6px", borderRadius: "var(--r-xs)",
            background: "var(--color-sunk)", color: "var(--color-ink)", border: 0, fontFamily: "inherit",
          }}>
          {TIMINGS.map((t) => <option key={t} value={t}>{TIMING_LABEL[t]}</option>)}
        </select>
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>the rest of it</span>
      </span>

      <span style={{ display: "grid", gap: 3, fontSize: 11.5, color: "var(--color-ink-3)" }}>
        {waits.length ? waits.map((w) => (
          <span key={w.seq} className="fig">#{w.seq}</span>
        )) : <span style={{ color: "var(--color-ink-3)" }}>nothing</span>}
      </span>
    </div>
  );
}
