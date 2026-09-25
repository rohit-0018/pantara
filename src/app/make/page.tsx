import Link from "next/link";
import type { CutRefusal } from "@/lib/cut/types";
import { handleOf, viewer } from "@/lib/db/session";
import { hydrateProjects } from "@/lib/db/projects";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Panel, Label, H, Btn, Chip, MemberName, Empty } from "@/components/prim";
import { MakeDesk, type PriceNote } from "@/components/MakeDesk";
import { whatWasAskedFor } from "@/lib/db/asked";
import { CutRefused } from "@/components/CutRefused";
import { AcceptForm } from "@/components/Accept";
import { BrickRow } from "@/components/brick";
import { shapes, priced } from "@/lib/making";
import { cutFor } from "@/lib/cut/cutter";
import { cutFor as savedCutFor } from "@/lib/db/cuts";
import { hydrate } from "@/lib/db/members";
import { acceptsOf } from "@/lib/db/accepts";
import { hydrateTemplates } from "@/lib/db/templates";
import { defaultAcceptance, designatedFor, designatedCount } from "@/lib/accept";
import { makeBlockRefusals, type Tier } from "@/lib/escalation";
import { blockAllowance, myBlocks, floorFor } from "@/lib/blocks";
import { actsOn } from "@/lib/acts";
import { Floor } from "@/components/Floor";
import { FrozenMoney } from "@/components/Frozen";
import { frozenSum } from "@/lib/frozen";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { DOMAINS } from "@/lib/taxonomy";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { ASSET_LABEL } from "@/lib/types";
import type { AssetKind } from "@/lib/types";
import { gbp } from "@/lib/fmt";

export const metadata = pageMeta("make");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

/* ⛔ ROUND 24 · H1 · THIS CONSTANT WAS THE OBJECTIVE, NOT AN EXAMPLE OF ONE.
   *Driven: `shapes()` received it on every request, so a vegan bakery in
   Lisbon, a carbon registry in Kenya and `asdfgh qwerty zxcvbn` all came back
   as the same nine crypto-protocol jobs at £281,000 — because what a member
   typed never left the browser.*
   ⚑ **IT STAYS, AS WHAT IT ALWAYS ACTUALLY WAS: the sentence the Workshop
   opens on when nobody has typed one.** A blank Workshop is the empty surface
   §FOUR-P forbids, and an example that says it is an example is not a lie. */
/* ⛔ ROUND 40 · N1 · `WORKED_EXAMPLE` IS DELETED, NOT DEMOTED. *A placeholder
   is still somebody else's trade sitting in his box, and his ruling is that
   nothing there is anybody else's.* **What stands in its place is a refusal
   nobody ever sees rendered**, because `MakeDesk` returns the ask box alone
   before it is reached — it exists so the type stays honest rather than being
   widened with an inline literal. ⚑ *`G11`'s shape: a refusal says what would
   make it pass, and here that is the member typing a sentence.* */
const NOTHING_ASKED = {
  ok: false as const,
  says: "Nothing has been described yet.",
  wouldPass: "Describe what you need in the box above.",
} satisfies CutRefusal;

export default async function Make({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const tab = (one(sp, "t") ?? "make") as "make" | "accept";
  const hue = SURFACE_HUE.make;
  /* ⛔ ROUND 23 · G5 · WHOSE DESK THIS IS, READ FROM THE SESSION. *It was `ME`
     — so the plan limit, the refusals, the acceptance defaults and the frozen
     sum were all the protagonist's, and an operator signing in met a standard
     member's cap on their own Workshop.* **`postBrick` writes under the session
     either way; this is the surface catching up with the act.** */
  const who = await viewer();
  const you = handleOf(who);
  /* ⛔ ROUND 28 · L1 · what this member says they take, from the record. */
  const accepts = await acceptsOf(you);
  /* ⛔ ROUND 26 · K1 · AND THE TIER FALLS BACK TO THE FLOOR, NOT TO THE
     PROTAGONIST. *It read `MEMBER_BY_HANDLE[you] ?? MEMBER_BY_HANDLE[ME]`, so a
     member this process has no record for was given Ines's tier — and the
     Workshop's plan limit, its refusals and its acceptance defaults are all
     priced off that one word.* **A member we cannot find is `standard`, which
     is what the next line already said for a member we can.** ⚑ `hydrate()` is
     why the miss is now rare rather than routine: a member who joined at the
     door is in the map before it is read. */
  await hydrate();
  const me = MEMBER_BY_HANDLE[you];
  const tier = (me?.tier ?? "standard") as Tier;

  /* ⛔ ROUND 24 · H1 · THE SENTENCE IS IN THE ADDRESS, AND THAT IS THE WHOLE
     ROW. *A cut must survive a reload — a member who types a paragraph, cuts
     it, and refreshes has not agreed to lose it — and `H3` owns the
     conversation as rows. Until then the address is the honest place: it is
     where a READ parameter belongs, it costs no table `H3` will have to
     replace, and it is shareable, which a piece of React state is not.* */
  const typed = one(sp, "ask")?.trim();
  /* ⛔ ROUND 40 · N1 · IT WAS `typed || WORKED_EXAMPLE` AND THAT WAS THE WHOLE
     FAULT. *With no `?ask=` the Studio cut a trade the member had never
     described, priced it three ways, and marked one option "Building this" in
     the present tense — to an account thirty seconds old.*
     > **HIS RULING, 2026-09-25: "Genuinely empty — just the ask box".**
     ⛑ **NOTHING IS CUT NOW, so no credit is spent and no other member's trade
     is read** — `MakeDesk` returns the box alone. ⚑ *Round 24's comment kept
     the constant as "the sentence the Workshop opens on when nobody has typed
     one", written when a blank surface was the fault; his ruling is that a
     borrowed one is worse.* */
  const typedObjective = typed || "";
  /* ⛔ ROUND 24 · H2 · THE CUTTER, AND IT MAY REFUSE. *Template first, a model
     where no template fits, and a refusal where neither can honestly answer —
     his ruling, and `lib/cut/cutter.ts` carries why the ORDER is the ruling
     rather than an implementation detail.* */
  await hydrateTemplates();
  /* ⛔ ROUND 36 · N6 · WHAT THE LIBRARY IS MISSING, ACROSS EVERYBODY'S DRAFTS.
     *`cut_turns` has kept every refused correction since round 24 — "the
     sentence that would have become a template" — and nothing has ever read
     one outside the cut that owned it.* **No handle comes back with them; the
     query selects no member.** */
  const asked = await whatWasAskedFor();
  /* ⛔ ROUND 36 · N3 · AND A MEMBER'S OWN PROJECTS COUNT. *`blocksOwnedBy`
     filters `BLOCKS` by owner and `blockAllowance` counts that — and the only
     `BLOCKS.push` in the product was `seed.ts`, so a member's own project could
     never count toward the limit they meet on this page, in either direction.* */
  await hydrateProjects();
  /* ⛔ ROUND 24 · H3 · A SAVED CONVERSATION OUTRANKS A PREVIEW. *`?ask=` is a
     cut nobody kept — `H1`'s address, a preview a link can carry. `?cut=` is a
     row: it has turns, it has corrections applied, and it is still there
     tomorrow.* **When both are in the address the row wins**, because the
     preview cannot hold what a member said to it. */
  const saved = who && one(sp, "cut") ? await savedCutFor(one(sp, "cut")!, who.id) : null;
  const objective = saved?.objective ?? typedObjective;
  /* ⛔ AND THE CUTTER IS NOT RUN ON AN EMPTY SENTENCE. *`cutFor("")` would ask
     the library and the model about nothing; worse, any fallback it has would
     put a shape on the page nobody asked for.* */
  const cut = saved
    ? { ok: true as const, path: saved.path, confidence: saved.confidence, from: saved.source, rows: saved.rows }
    : objective ? await cutFor(objective) : NOTHING_ASKED;
  const cuts = cut.ok ? shapes(objective, cut) : [];
  const prices: Record<string, PriceNote> = {};
  for (const s of cuts) for (const r of s.bricks) if (!prices[r.typeCode]) prices[r.typeCode] = priced(r.domain, r.typeCode);

  const allow = blockAllowance(you, tier);
  const refusals = makeBlockRefusals(you).filter((r) => !r.rule.includes("running"));

  const seeded = defaultAcceptance(you);
  const count = designatedCount(seeded);
  const designated = designatedFor(seeded, 6);
  /* ⛔ ROUND 20 · W2 · EVERY PROJECT YOU ARE IN, not only the ones you run.
     Driven for `ines`: 2 owned, 9 holding — the floor showed 18% of itself. */
  const floor = floorFor(you, actsOn);
  /* ⛔ ROUND 20 · W3 · money that cannot move. Computed at request time and
     never stored: an age goes stale at one day per day. */
  const stuck = frozenSum(you);
  /* ⛔ B1 · which half leads. Computed from the member's own record. */
  const running = floor.length > 0;
  /* ⛔ ROUND 40 · N1 · HAS THIS MEMBER ASKED FOR ANYTHING AT ALL.
     > **HIS RULING: "Genuinely empty — just the ask box".**
     *`?ask=` is a preview a link can carry and `?cut=` is a saved row; with
     neither, the member has described nothing and the surface says so and
     stops.* ⚑ **It is not the same question as `running`** — a member with
     projects has a floor to read whether or not they are typing. */
  const nothingAsked = !typed && !saved;

  return (
    /* ─── ROUND 20B · B1 · ONE TAB, CALLED PANTARA STUDIO ────────────────────

       **His words, twice:** *"the workshop… should be merged into a new tab
       called **pantara studio** which is where all the stuff we were talking
       about gantt charts and the like were being discussed."*

       ⛔ **IT STAYS AT `/make` AND THAT IS NOT LAZINESS, IT IS `W1`'s RULING
       APPLIED AGAIN.** *Driven this round: `/make` carries **23** inbound
       references across the tree and `/studio` does not exist.* **A new slug
       creates a second Studio and orphans twenty-three links.** *The NAME is
       his and lives in one place — `surfaces.ts:30` — which the rail tile, the
       tab title, the palette and the map chip all read.*

       ── ⛔ THE JUDGEMENT THIS ROW OWNS, WITH TWO ALTERNATIVES KILLED FIRST ──

       **Making and running are different jobs in different moods: one is empty
       and hopeful, one is full and accountable.** Three ways to put them on one
       surface, and two die in writing:

       ⛔ **① A TAB ROW — `Make` / `Run`. KILLED.** *Round twenty's `W2` deleted
       a tab row from THIS EXACT SURFACE eleven commits ago, for the reason that
       a tab row on the surface he called clunky is the complaint rebuilt.*
       **Putting one back the round after is undoing `W2`, and it would be the
       third time this product has answered "two jobs on one page" with a tab.**

       ⛔ **② BOTH HALVES OPEN, STACKED. KILLED, AND IT IS WHAT SHIPS TODAY.**
       *The bench is ~900px before the floor begins, and the floor runs to
       eleven rows for the signed-in member, under a frozen-money panel of six.*
       **The brief's own bar: "a tab that opens onto both halves shouting is
       worse than the two separate places it replaces."** *It fails
       calm-at-rest by arithmetic, not by taste.*

       ✅ **③ THE HALF WITH SOMETHING IN IT LEADS, AND THE OTHER IS A DOOR.**
       *The mood difference IS the design and the record already sizes it:
       `W2` drove that **27 of 65 members are in exactly one project and 8 are
       in none**.* **A member with work running opens this tab to run it — that
       is what they came back for — and the bench becomes one line they press.
       A member with nothing running gets the bench at full height, because for
       them there is nothing else true.** ⚑ *Nothing is hidden from anybody;
       what changes is which half is open when you arrive, and the surface
       computes that from your own record rather than from a preference.* */
    <Shell title="Pantara Studio" sub={tab === "accept" ? "What you accept" : running ? "What you are running" : "Start something"} hue={hue} wide>
      {/* ⛔ ROUND 22 · E5 · WHOSE LIFE THIS IS. The record is generated
          around one protagonist — `D4` named that boundary and it has not
          moved — so a member who is not them reads somebody else's figures
          here. Saying so is the only honest thing this round can do, and the
          sentence names what puts their own rows on it. */}
      {/* ⛔ ROUND 40 · N2 · THE BANNER IS GONE BECAUSE ITS CAUSE IS.
          > **HIS RULING, 2026-09-25: "Remove the borrowed content instead"** —
          > *he was offered a better disclaimer and took the cause.*
          ⛔ **IT PRINTED A FICTIONAL PERSON'S NAME TO HIS FACE** — *"Part of
          this home is Ines Okonkwo-Barreto's record, not yours"* — *and round 22
          chose a real-sounding name deliberately, in order to be honest; that
          reasoning was put to him and he ruled against it.*
          ⛑ **N1 REMOVED WHAT IT DESCRIBED, SO KEEPING IT WOULD BE THE PRODUCT
          APOLOGISING FOR SOMETHING NO LONGER TRUE** — which is `BRIEF-40`'s own
          trap: the same fault in reverse. */}
      <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>

        {/* ⛔ ROUND 16 · §J1 · THE WORKSHOP'S ACT WAS EIGHT HUNDRED PIXELS DOWN,
            AND WHAT SAT AT THE TOP WAS A TAB. `Make work` and `What you accept`
            are two jobs on one surface and the chip says which you are on —
            that is navigation, and navigation is not an action. The act is
            posting what you cut, and it lives at the bottom of the desk. This
            names it at the top and lands on it. */}
        {/* ⛔ ROUND 20 · W2 · THE TAB ROW IS GONE. *"Post a brick or a block"*
            was never two tabs: the analyst returns three cuts and **one IS a
            brick, a sequence IS a block**, and the choice is priced rather
            than tabbed. A tab row on the surface he called clunky is the
            complaint rebuilt.

            ⚑ THE CLAIM IS KEPT AND THE TAB IS NOT: *What you accept* is one
            line at the foot of the bench carrying its own count, below. */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {/* ⛔ ROUND 20B · B1 · THE LABEL FOLLOWS THE ORDER. With the running
              half leading, a brand control reading "Make work" sits above
              content it is not about — round sixteen's rule is that the primary
              sits with the fact that motivates it, and the fact beside this one
              is a plan warning. It is the same target as the bench door below
              and now says the same thing. */}
          {tab === "make" && (
            <Btn href="#desk" tone="brand">{running ? "Start something new" : "Make work"}</Btn>
          )}
          {/* ⛔ ROUND THREE B3 · "Running 2 of 1 blocks." `ME` is standard, the
              cap is 1, and she owns two — so the chrome asserted an impossible
              ratio on every load of the tab. Over the cap is a real state and it
              deserves its own sentence; "2 of 1" is not one. */}
          <span style={{ fontSize: 13, color: allow.limit !== Infinity && allow.used > allow.limit ? "var(--color-delivered-deep)" : "var(--color-ink-3)" }}>
            {allow.limit === Infinity
              ? <>Running <span className="fig" style={{ fontWeight: 650 }}>{allow.used}</span> blocks, no cap</>
              : allow.used > allow.limit
              ? <>Running <span className="fig" style={{ fontWeight: 650 }}>{allow.used}</span> blocks · your plan allows <span className="fig" style={{ fontWeight: 650 }}>{allow.limit}</span></>
              : <>Running <span className="fig" style={{ fontWeight: 650 }}>{allow.used}</span> of <span className="fig" style={{ fontWeight: 650 }}>{allow.limit}</span> blocks</>}
          </span>
        </div>

        {tab === "make" ? (
          <>
            {/* ⛔ ROUND 20B · B1 · THE HALF WITH SOMETHING IN IT LEADS. The
                two alternatives are killed above the `Shell`. Nothing is
                hidden from anybody — what changes is which half is open when
                you arrive, and the surface computes that from the member's own
                record rather than from a preference. */}
            {running ? (
              <>
                {/* ⛔ THE RUNNING HALF FIRST — money that cannot move is about
                    every project at once, so it precedes the one-row-per-
                    project floor. */}
                <FrozenMoney sum={stuck} home="/make" />
                <Floor rows={floor} me={you} />

                {/* ⛔ AND THE BENCH IS A DOOR, NOT A SECTION. A member with
                    eleven projects running did not open this tab to type a new
                    objective; they came back to run what they have. The bench
                    is one press away and says what it is. */}
                <Link href="/make#desk" className="mk-bench" style={{ ["--fl-deep" as string]: hue.deep }}>
                  <b>Start something new</b>
                  <span>Describe what you need. It comes back as priced jobs, in the order they have to happen — one job, a sequence, or run wide.</span>
                </Link>
                <span id="desk" style={{ display: "block", scrollMarginTop: 76 }} />
                {/* ⛔ ROUND 24 · H2 · A REFUSAL IS ITS OWN SURFACE. *The desk IS a cut —
                    three shapes, a configuration table, prices, a post control — so
                    with no cut there is no desk, and mounting one with nine tenths
                    hidden is how a surface ends up with half its state
                    unreachable.* */}
                {/* ⛔ ROUND 40 · N1 · NOTHING ASKED IS NOT A REFUSAL. *With no
                    sentence `cut.ok` is false, so this fell to `CutRefused` and
                    printed "cannot cut" at a member who had not asked for
                    anything — a refusal is an answer to a question.* */}
                {cut.ok || nothingAsked ? (
                  <MakeDesk shapes={cuts} prices={prices} objective={objective} typed={!!typed || !!saved} saved={saved} hue={hue} accepts={accepts} asked={asked}
                    refusals={refusals}
                    allowance={{ used: allow.used, limit: allow.limit, atLimit: allow.atLimit }} />
                ) : (
                  <CutRefused objective={objective} says={cut.says} wouldPass={cut.wouldPass} hue={hue} />
                )}
              </>
            ) : (
              <>
                {/* ⛔ NOTHING IS RUNNING, SO THE BENCH IS AT FULL HEIGHT AND
                    LEADS. Driven in round 20: 8 of 65 members are in no project
                    at all — for them there is nothing else true, and a floor
                    above the bench would be an empty room with the door at the
                    back. */}
                <span id="desk" style={{ display: "block", scrollMarginTop: 76 }} />
                {/* ⛔ ROUND 24 · H2 · A REFUSAL IS ITS OWN SURFACE. *The desk IS a cut —
                    three shapes, a configuration table, prices, a post control — so
                    with no cut there is no desk, and mounting one with nine tenths
                    hidden is how a surface ends up with half its state
                    unreachable.* */}
                {/* ⛔ ROUND 40 · N1 · NOTHING ASKED IS NOT A REFUSAL. *With no
                    sentence `cut.ok` is false, so this fell to `CutRefused` and
                    printed "cannot cut" at a member who had not asked for
                    anything — a refusal is an answer to a question.* */}
                {cut.ok || nothingAsked ? (
                  <MakeDesk shapes={cuts} prices={prices} objective={objective} typed={!!typed || !!saved} saved={saved} hue={hue} accepts={accepts} asked={asked}
                    refusals={refusals}
                    allowance={{ used: allow.used, limit: allow.limit, atLimit: allow.atLimit }} />
                ) : (
                  <CutRefused objective={objective} says={cut.says} wouldPass={cut.wouldPass} hue={hue} />
                )}
                {/* ⛔ ROUND 40 · N1 · AND NEITHER IS SHOWN TO A MEMBER WITH
                    NEITHER. *`Floor` is empty for them and `frozenSum` is now
                    their own — both correctly render nothing of substance, and
                    two empty panels under an empty ask box is the space the
                    opened references leave alone.* */}
                {!nothingAsked && <><FrozenMoney sum={stuck} home="/make" /><Floor rows={floor} me={you} /></>}
              </>
            )}

            {/* ⛔ ROUND 20B · B4 · WHAT THIS TAB CANNOT DO YET, IT SAYS — AND IT
                SAYS IT ONCE, IN THE PRODUCT'S OWN WORDS.

                Driven: the Studio's whole stack carries **0 `onAct` callbacks,
                0 API routes and 0 server actions** — the four `onAct` sites in
                the tree are `ClerkDoc` and `Countersign`, neither of them
                here. Every act on this surface renders a pill reading
                *"Written to … — nothing has moved yet"* and changes nothing.

                ⛔ **`ActBtn`'s `records` ALREADY SAYS THIS AND THE ROW FORBIDS
                A SECOND WAY OF SAYING IT** — so this is not a badge on
                thirty-nine controls. It is the same sentence, once, where a
                member can read it BEFORE pressing rather than after. **Joining
                the two halves into one confident-looking tab is exactly the
                moment that stops being obvious.** */}
            {/* ⛔ ROUND 24 · H2 · THIS SENTENCE HAD STOPPED BEING TRUE AND WAS
                STILL ON THE PAGE. *Round 20B wrote "every act in this Studio
                writes to a record and MOVES NOTHING YET"; round 23 wired
                thirteen acts and `npm run act` counts thirteen that move the
                row.* **`ROUND-15`'s sharpest fault, exactly: a stale claim is
                found by driving, and a stale REFUSAL is found by nothing,
                because everything about it reads as rigour.**
                ⚑ *Found while `H2` was rendering a refusal twenty pixels above
                it, and corrected here rather than filed — a surface that
                disclaims a capability it has teaches a member not to press.* */}
            <p className="mk-honest">
              Taking, delivering, ticking and posting all move the record now — the pill after a
              press names the row. <b>The signing, the money and the calendar are the next rounds.</b>
            </p>

            {/* ⛔ ROUND 20 · W2 · THE CLAIM IS KEPT AND THE TAB IS NOT. One
                line at the foot, carrying its own count. */}
            {/* ⛔ ROUND 40 · N1 · NOT ON A STUDIO NOBODY HAS ASKED ANYTHING OF.
                *The line itself is a door to the member's own declaration, which
                is theirs — but its figure counts open jobs across the market and
                reads as "44 matched to it right now" on a page his ruling says
                is "just the ask box".* ⛑ **It returns the moment there is a cut
                to read it against**, which is where it was always useful. */}
            {!nothingAsked && (
              <Link href="/make?t=accept" className="mk-accept" style={{ ["--fl-deep" as string]: hue.deep }}>
                <b>What you will accept</b>
                <span>A standing declaration, not a search — work arrives designated to you with the clauses it satisfied attached.</span>
                <em className="fig">{count} matched to it right now</em>
              </Link>
            )}
          </>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.35fr) minmax(0,1fr)", gap: 26, alignItems: "start" }} className="mk-split">
            <section style={{ display: "grid", gap: 4 }}>
              <div style={{ display: "grid", gap: 9, paddingBottom: 6 }}>
                <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(24px, 3.4vw, 44px)", letterSpacing: "-0.035em", lineHeight: 1.06, margin: 0 }}>
                  What you will accept
                </h1>
                <p style={{ fontSize: 15, color: "var(--color-ink-2)", lineHeight: 1.5, margin: 0, maxWidth: "60ch" }}>
                  A standing declaration, not a search. Set it once and work arrives designated to you,
                  with the clauses it satisfied attached. Every line below is a refusal as much as a preference.
                </p>
              </div>
              <AcceptForm
                seeded={seeded}
                domains={DOMAINS.map((d) => d.id)}
                assets={Object.keys(ASSET_LABEL) as AssetKind[]}
                count={count}
              />
            </section>

            {/* ⛔ B5 · this panel moved into `Accept.tsx`. It was a server
                component rendering `designatedFor(seeded, 6)` — the SEEDED
                declaration — so it showed six Token jobs under a form that had
                just refused Token, and six jobs under "Nothing is being matched
                to you." A panel that names what your declaration catches has to
                be reading the declaration. */}
          </div>
        )}
      </div>
    </Shell>
  );
}
