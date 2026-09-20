import Link from "next/link";
import { FigText } from "./draw";
import { Withheld } from "./Withheld";
import { Shell } from "./Shell";
import { Icon } from "./icons";
import { PRICE_OF } from "@/lib/pricing";

/* §W · a House place a member has not bought is not hidden — it is shown
   locked, for the same reason the switcher draws its locked stages: a
   progression you cannot see is a wall. What is withheld here is the DATA, not
   the description of it. */
/* ⛔ ROUND NINE · THE GATE PROMISED A READ IT DID NOT OFFER.
   Its own copy says "nothing about what it does is a secret, and you can read
   all of it before you decide" — and then gives you two links, one to the price
   list and one to the Analyst. `?preview=1` exists on every gated route and
   only `/life` ever offered the button.

   The consequence on Flows was total: `seed.ts:87` makes the `pantara` house
   account the only `tier: "house"` row in the product, so `isHouse()` is false
   for every human account and `/flows` ALWAYS rendered this gate. 275 lines of
   FlowCanvas were dead code in the running product — a surface nobody could
   reach, and the gate in front of it was the reason.

   A locked door you can read is this product's own rule. Now the gate carries
   the read. */
export function HouseGate({
  name, hue, what, tier = "house", preview, behind, demo, withheld,
}: { name: string; hue: { solid: string; room: string; deep: string }; what: string;
  tier?: "operator" | "house";
  /** ⛔ 9V · WHAT IS BEHIND THE GATE, COUNTED FROM THE RECORD.
   *  The gate's own promise is *"nothing about what it does is a secret, and
   *  you can read all of it before you decide"* — and it kept that promise with
   *  a paragraph and three buttons, over four hundred pixels of empty ground.
   *  A paywall that will not say how much is behind it is asking to be trusted
   *  on exactly the point it is being paid for.
   *
   *  ⚑ FIGURES, NEVER CONTENT. A count is the honest half: it says the thing
   *  exists and how much of it there is, without giving away the work. The
   *  Life door reached the same shape an hour earlier from the other
   *  direction — counts of who is on the other side of your card, never who. */
  behind?: { figure: string; label: string }[];
  /** ⛔ ROUND 13 · AND THE OTHER HALF OF THE PROMISE. Counts say the thing
   *  EXISTS; they cannot say what it IS. A person who has never seen a Clerk
   *  contract still does not know what one is after reading "1 contract, 3
   *  forms, 6 questions". `demo` is the room for one worked example, drawn from
   *  the record, which is what `BRIEF-4.md` §T has asked for all along: show
   *  the thing. Optional, because a gate with nothing worth showing should show
   *  nothing rather than invent something. */
  demo?: React.ReactNode;
  /** ⛔ ROUND 14 · the SHAPE of what is withheld, when the gate has no worked
   *  example to show. Bones, never strings — see `components/Withheld.tsx`. */
  withheld?: { shape: "rows" | "canvas"; note: string };
  /** the route's own `?preview=1` href. Without it the gate keeps its promise
      unkept, so every caller passes one. */
  preview?: string }) {
  return (
    <Shell title={name} sub={tier === "house" ? "House only" : "Operator and above"} hue={hue} wide>
      <div style={{ display: "grid", gap: 22, paddingTop: 6 }}>
        <div style={{ borderRadius: "var(--r-room)", overflow: "hidden", background: hue.room, color: hue.deep }}>
          {/* ⛔ 9V · THE BAR IS THE HUE'S `deep` STEP, AND IT TOOK TWO ATTEMPTS.
              Hard white on SEO's `solid` read 4.02:1 against a 4.5 floor at
              11.5px while clearing on the Clerk's slate — the same bar, two
              tabs, one passing and one failing, because the gate is shared and
              the hues are not. `inkOn` then chose dark ink and got **4.48:1**,
              two hundredths short: Jade `#0e8f7a` is the MID-TONE TRAP the
              Board documented, where neither ink nor white clears.

              The answer is not a better chooser, it is a better ground. Every
              hue's `deep` step exists precisely so white can sit on it, and a
              paywall's header reading as a seal rather than a swatch is the
              better drawing anyway. One decision, three tabs. */}
          <div style={{ background: hue.deep, color: "#fff", padding: "13px clamp(20px, 3vw, 32px)", display: "flex", gap: 12, alignItems: "center" }}>
            <Icon name="premium" size={17} />
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.17em", textTransform: "uppercase" }}>{tier === "house" ? "House only" : "Operator and above"}</span>
            {/* ⛔ white at 80% on the gate's own solid reads 3.74:1 against a 4.5 floor at
    11.5px — the price is the one string on a paywall that has to be readable,
    and it was the one string dimmed. Pre-existing; fixed here because it is in
    the component this commit is already editing and the gate is shared by three
    tabs. */}
<span className="fig" style={{ marginLeft: "auto", fontSize: 11.5 }}>{PRICE_OF[tier].label}</span>
          </div>
          {/* ⛔ ROUND 13 · F3 · AIR. Whitespace share is a MEASUREMENT and on
              `/clerk` it came out FLAT after the round's cuts, because the
              worked example put back roughly what the sentence took out. The
              honest way to move a whitespace number is to add whitespace: the
              gate's blocks clear each other by a section's worth of paper
              rather than by a paragraph's, which is the same correction the
              door needed. */}
          <div style={{ /* ⛔ ROUND 14 · the gap was RAISED to 38 here and put back. On a
                  gate the page is exactly one viewport tall, and
                  `whitespaceShare` samples text coverage over that fixed
                  height — so spreading the same words further apart moves text
                  into rows that were empty and the number goes DOWN. On a page
                  that does not scroll, air is bought by cutting words, not by
                  adding gap. */
              padding: "clamp(36px, 5vw, 66px) clamp(20px, 3vw, 32px)", display: "grid", gap: 30, maxWidth: 780 }}>
            <h1 className="display" style={{ fontSize: "clamp(32px, 5vw, 64px)", letterSpacing: "-0.04em", lineHeight: 1 }}>
              {name}
            </h1>
            {/* ⛔ ROUND 13 · F3 · THIRTY-SEVEN WORDS TO NINE, AND IT IS THE
                `demo` SLOT THAT MADE THE CUT POSSIBLE. The sentence promised
                "nothing about what it does is a secret, and you can read all of
                it before you decide" — and then did not show any of it, so the
                promise had to be made in words. A worked example keeps it
                without saying it, which is `BRIEF-4.md` §T and also `VOICE.md`
                §④(c): if a third of the words can come out and the meaning
                survives, they were never carrying the meaning. */}
            {/* ⛔ ROUND 14 · S3 · "Read all of it before you decide" was the
                caption of the button eight lines below it, which reads "Look at
                it first". One of them can go and it is not the button. */}
            <p style={{ fontSize: 17.5, lineHeight: 1.5, color: "var(--room-ink-2)" }}>
              Where you {what}.
            </p>
            {behind && behind.length > 0 && (
              <div className="hg-behind">
                <span className="eyebrow" style={{ ["--eyebrow-ink" as string]: "var(--room-ink-2)" }}>What is already behind it</span>
                <div className="hg-behind-row">
                  {behind.map((b) => (
                    <span key={b.label} className="hg-behind-fig">
                      <FigText value={b.figure} size={24} weight={800} className="display" />
                      <i>{b.label}</i>
                    </span>
                  ))}
                </div>
                {/* ⛔ ROUND 14 · S3 · and it said it a third time. The eyebrow
                    is "What is already behind it" — ALREADY is the whole of
                    "counted from the record, now", and the figures are the
                    record by construction. The foot is gone. */}
              </div>
            )}

            {/* ⛔ ROUND 13 · the worked example, when the gate has one. It sits
                between the counts and the controls because that is the order of
                the argument: it exists, here is one, here is the door. */}
            {demo}
            {!demo && withheld && <Withheld shape={withheld.shape} hue={hue.solid} note={withheld.note} />}

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {/* ⛔ ROUND 16 · §J1 · THE BRAND FILL, NOT THE SURFACE HUE. This
                  is the primary action of a locked door and it was painted in
                  the colour of the tab behind it — so on a page whose whole
                  subject is a hue, the one control that matters looked like
                  more of the subject. `npm run job` reported `/clerk` as having
                  no primary action at all, and it was right: the product has
                  ONE signal for "this is the thing to press", and a door that
                  does not wear it is not wearing it.
                  ⚑ The hue does not leave — it is still the room, the mark and
                  the rule. It stops being the button. */}
              <Link href="/premium" style={{
                display: "inline-flex", alignItems: "center", gap: 10, height: 48, padding: "0 26px",
                borderRadius: "var(--r-pill)", background: "var(--color-brand)", color: "var(--color-ink)",
                fontSize: 15, fontWeight: 700,
              }}>See what {tier === "house" ? "House" : "Operator"} opens <span aria-hidden>→</span></Link>
              {/* ⛔ ROUND 13 · THREE EQUAL DOORS ON A PAYWALL IS NO DOOR. "See
                  what Operator opens", "Ask what it would find" and "Look at it
                  first" gave a visitor three pills of the same height and asked
                  them to rank the options. Two: buy, or look. The Analyst is on
                  every screen in this product already — it is the bar across
                  the top of this one. */}
              {preview && (
                <Link href={preview} style={{
                  display: "inline-flex", alignItems: "center", height: 48, padding: "0 24px",
                  borderRadius: "var(--r-pill)", background: "transparent", color: hue.deep,
                  fontSize: 15, fontWeight: 650, outline: `1.5px solid ${hue.solid}`, outlineOffset: -1.5,
                }}>Look at it first</Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
