import * as React from "react";
import { withFrom } from "@/lib/from";
import { below } from "@/lib/type";
import Link from "next/link";
import { Avatar, PremiumMark } from "./Picture";
import { MarkGrid, MarkRule } from "./Mark";
import { SpringNum } from "./draw";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { standingOf, earnedFace } from "@/lib/standing";
import { money } from "@/lib/fmt";
import { STATE_HUE, STATE_MEANS, DOMAIN_HUE } from "@/lib/palette";
import type { BrickState, DomainId } from "@/lib/types";

export const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/* ── Label. Sentence case, weight 600. Not a shouty tracked micro-label. ── */
export function Label({
  children, className, as: As = "div", style, tone,
}: { children: React.ReactNode; className?: string; as?: React.ElementType; style?: React.CSSProperties; tone?: string }) {
  return <As className={cx("label", className)} style={{ ...(tone ? { color: tone } : {}), ...style }}>{children}</As>;
}
export const Micro = Label;   /* v1 alias, kept so older surfaces compile */

/* ── Figures ─────────────────────────────────────────────────────────────── */
export function Fig({
  value, unit, size = 15, weight = 600, dim, className, prefix, tone,
}: { value: string | number; unit?: string; size?: number; weight?: number; dim?: boolean; className?: string; prefix?: string; tone?: string }) {
  return (
    <span className={cx("fig", className)} style={{ fontSize: size, fontWeight: weight, color: tone ?? (dim ? "var(--color-ink-3)" : undefined), whiteSpace: "nowrap", letterSpacing: "-0.03em" }}>
      {/* ⛔ T5 · the same rule as `SpringNum`: the unit takes a rung. */}
      {prefix && <span style={{ fontSize: below(size, 2), color: "var(--room-ink-3)" }}>{prefix}</span>}
      {value}
      {unit && <span style={{ fontSize: below(size, 2), color: "var(--room-ink-3)", marginLeft: 1 }}>{unit}</span>}
    </span>
  );
}

/* ⛔ ROUND 9V · V-F1 · EVERY MONEY FIGURE IN PANTARA COMES THROUGH HERE.
   `Money` is what almost every money figure in this product is rendered by, and
   it rendered a STRING. `SpringNum` had 32 files; this one function has more
   call sites than all of them together — so the round's F1 floor was never
   going to be met tab by tab. It was going to be met here or not at all.

   ⚑ THE TYPOGRAPHY IS PRESERVED EXACTLY, WHICH IS THE WHOLE RISK OF THE CHANGE.
   `money()` splits £31,600 into a figure "31.6" and a unit "k" so the unit can
   be drawn smaller and dimmer, and that split is the product's money grammar on
   every surface. So the figure goes to `SpringNum` and the unit rides as its
   `suffix`, rather than letting `SpringNum`'s own `compact` flag re-format the
   number — which would have printed "31.6k" at one size and quietly restyled
   several hundred figures in one commit.

   ⛔ AND THE DECIMALS ARE READ OFF THE STRING, NOT ASSUMED. `money()` gives two
   places above £10m, one above £1k, none below — the same fault the Doorway's
   own parser had this round, where a hardcoded `toFixed(1)` turned £6.71m into
   £6.7m. A formatter that rounds the figure it was handed is worse than none.

   The sign belongs outside the symbol: −£40.1k, never £-40.1k. */
export function Money({ gbp, size = 15, weight = 600, tone }: { gbp: number; size?: number; weight?: number; tone?: string }) {
  const { figure, unit, negative } = money(gbp);
  return (
    <SpringNum value={Math.abs(Number(figure))} decimals={(figure.split(".")[1] ?? "").length}
      prefix={negative ? "−£" : "£"} suffix={unit || undefined}
      size={size} weight={weight} tone={tone} />
  );
}

/* ── State. Colour and a word. A stranger reads it without instruction. ─── */
export function StateMark({ state, size = "md", showMeaning }: { state: BrickState; size?: "sm" | "md"; showMeaning?: boolean; showRule?: boolean }) {
  const h = STATE_HUE[state];
  return (
    <span
      title={showMeaning ? undefined : STATE_MEANS[state]}
      /* ⛔ ROUND 23 · G3 · THE STATE AS AN ATTRIBUTE, FOR THE SAME REASON
         `data-figure` EXISTS. *`life.mjs` asked the PAGE whether it contained
         the word "verified" and got a yes from a legend, a tooltip and a
         sentence about what verified means — it reported a job closed on one
         tick when nothing had closed at all.* **An instrument must ask an
         element what it IS, not what its text says**, and round 21 paid for
         this lesson once already on a rolling figure. */
      data-state={state}
      style={{
        /* A nowrap chip in a flex row is the classic overflow: it refuses to
           shrink and hangs out of its card. It may shrink, it may not exceed its
           container, and the meaning is what gives way first — never the state. */
        display: "inline-flex", alignItems: "center", gap: 6,
        height: size === "sm" ? 20 : 24, padding: size === "sm" ? "0 8px" : "0 10px",
        borderRadius: "var(--r-pill)", background: h.room, color: h.deep,
        fontSize: size === "sm" ? 11.5 : 11.5, fontWeight: 600,
        maxWidth: "100%", minWidth: 0, flex: "0 1 auto", overflow: "hidden",
      }}
    >
      <span style={{ width: 3, height: 10, borderRadius: 2, background: h.solid, flex: "0 0 auto" }} />
      <span style={{ whiteSpace: "nowrap", flex: "0 0 auto" }}>{h.label}</span>
      {showMeaning && (
        <span style={{ fontWeight: 400, color: "var(--room-ink-2)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          · {STATE_MEANS[state]}
        </span>
      )}
    </span>
  );
}

/* ── The confirm mark. Verification, drawn. ──────────────────────────────── */
export function Seal({ size = 18, title }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" style={{ display: "block", flex: "0 0 auto" }} role={title ? "img" : undefined} aria-hidden={!title}>
      {title && <title>{title}</title>}
      <circle cx="10" cy="10" r="10" fill="var(--color-verified)" />
      <path d="M5.6 10.3l2.9 2.9 5.9-6.2" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Member name, carrying the identity square and any earned ink. ──────── */
export function MemberName({
  handle, size = 13, showHandle, square = true, squareSize = 22, bold, noLink, onDark, from,
}: { handle: string; size?: number; showHandle?: boolean; square?: boolean; squareSize?: number; bold?: boolean; noLink?: boolean;
  /** ⛔ ROUND 19 · S2 · the way back, for a caller that is a workspace. The
   *  loop gate found this exact link three times: the OWNER of a project is
   *  named in its hero, and an owner who holds no job in it has a record page
   *  that names nothing about the work — so it was the one door out with no
   *  door back. `lib/from.ts`. */
  from?: string;
  /** ⛔ On a dark ground the earned-face ink and the default ink are both
      near-black, so the name renders invisible AT REST. Any caller placing a
      name on the dark room must say so. */
  onDark?: boolean }) {
  const m = MEMBER_BY_HANDLE[handle];
  /* ─── ⛔ ROUND 29 · N4 · A MEMBER THIS BUNDLE CANNOT RESOLVE IS STILL A DOOR ──
     > # ⛔ **THIS BRANCH RENDERED A DEAD SPAN, AND IT IS WHY 53 OF 53 FACES ON `/wire` LED NOWHERE.**
     > *`lib/db/members.ts`'s `hydrate()` tops up the SERVER's copy of
     > `MEMBER_BY_HANDLE`. `PostCard.tsx` is `"use client"`, so in the browser
     > this map is the GENERATED fixture — and every member who joined at the
     > door falls through here.* **Driven: for those authors there was no link to
     > their record anywhere on the page.**
     ⚑ **NOT KNOWING SOMEBODY'S NAME IS NOT A REASON TO HIDE THEM.** *A handle in
     a post is a member: `/record/<handle>` resolves them on the server and
     `Arrived.tsx` draws them.* **The component degrades to the handle — which it
     always did — and keeps the door, which it should never have dropped.**
     ⛔ *The real repair is that a client bundle should not be reading a
     server-hydrated map at all; that is the 205-call-site seam `lib/db/members.ts`
     prices, and it is a round of its own. This is the half that costs one line
     and is correct on its own terms.* */
  if (!m) {
    const bare = <span className="fig" style={{ fontSize: size }}>@{handle}</span>;
    if (noLink) return bare;
    return <Link href={withFrom(`/record/${handle}`, from ?? "")} className="hoverable">{bare}</Link>;
  }
  const face = earnedFace(standingOf(handle).delivered);
  const house = handle === "pantara";
  const inner = (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
      {square && <Avatar handle={handle} size={squareSize} />}
      <span style={{
        fontSize: size, fontWeight: bold ? 650 : 550,
        /* `face.write`, not `face.ink` — the tier colour fills the face and a
           darker step of the same hue writes the name. Gold was 3.12:1. */
        color: onDark ? "var(--color-oink)" : house ? "var(--color-brand-ink)" : face ? face.write : "var(--color-ink)",
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        textDecoration: m.removed ? "line-through" : undefined,
      }}>{m.name}</span>
      <PremiumMark handle={handle} size={Math.max(12, Math.round(size * 0.86))} />
      {showHandle && <span className="fig" style={{ fontSize: below(size, 1), color: onDark ? "var(--color-oink-2)" : "var(--color-ink-3)" }}>@{handle}</span>}
    </span>
  );
  if (noLink) return inner;
  return <Link href={withFrom(`/record/${handle}`, from ?? "")} style={{ minWidth: 0 }} className="hoverable">{inner}</Link>;
}

/* ── Chip. Pills are actions; rounded rectangles are content (Spotify). ─── */
export function Chip({
  children, active, onClick, count, href, tone, title, hue, wrap,
}: {
  children: React.ReactNode; active?: boolean; onClick?: () => void; count?: number;
  href?: string; tone?: "quiet" | "solid" | "brand" | "house" | "seal"; title?: string;
  hue?: { solid: string; room: string; deep: string }; wrap?: boolean;
}) {
  const style: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: 7,
    minHeight: 32, padding: wrap ? "7px 14px" : "0 14px",
    borderRadius: "var(--r-pill)", fontSize: 13, fontWeight: 600,
    whiteSpace: wrap ? "normal" : "nowrap",
    textAlign: wrap ? "left" : undefined,
    flex: wrap ? "0 1 auto" : "0 0 auto",
    lineHeight: wrap ? 1.35 : undefined,
    transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), transform var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
    /* ⛔ ROUND NINE · SELECTING A FIELD DELETED ITS COLOUR.
       Two round-two agents found this independently, on the Workshop and on
       Onboarding: a Chip carrying a domain hue drops it entirely when `active`
       and turns flat ink. So at the exact moment a member declares which field
       is theirs, the twelve-hue system — this product's signature — switches
       off. A selected chip now fills with the hue's own DEEP ink and writes in
       that hue's room, which is the same solid/deep grammar `SYSTEM-9` §②
       states, inverted. Selection still reads as unmistakably selected; it just
       no longer costs the product its colour. */
    ...(active && hue
      ? { background: hue.deep, color: hue.room }
      : active || tone === "solid"
      ? { background: "var(--color-ink)", color: "var(--color-paper)" }
      : tone === "brand" || tone === "house"
      ? { background: "var(--color-brand)", color: "var(--color-ink)" }
      : tone === "seal"
      ? { background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }
      : hue
      ? { background: hue.room, color: hue.deep }
      : { background: "var(--color-sunk)", color: "var(--color-ink-2)" }),
  };
  const inner = (
    <>
      {hue && <span style={{ width: 3, height: 11, borderRadius: 2, background: active ? hue.room : hue.solid }} />}
      {children}
      {/* ⛔ ROUND THREE · THE COUNT USED `--room-ink-3` NO MATTER WHAT THE CHIP
          WAS FILLED WITH. On a hue's room tint that is 4.42:1 and on the
          sunk ground it is fine — so the same token failed on half the chips
          in the product and passed on the other half, which is how it survived.
          A chip's count is written in the chip's OWN ink, one step quieter by
          weight rather than by a different colour. */}
      {/* ⛔ ROUND 9V · V-F1 · A CHIP'S COUNT IS A FIGURE, and `Chip` is read by
          every tab in the product — so this one line is V-F1's reach across
          dozens of surfaces at once. `SpringNum` wraps `AnimateNumber` and
          keeps the resting text as the true value in the served markup. */}
      {count !== undefined && (
        <SpringNum value={count} size={11.5} weight={550}
          tone={hue && !active ? hue.deep : active ? undefined : "var(--color-ink-2)"} />
      )}
    </>
  );
  if (href) return <Link href={href} style={style} title={title} className="chip">{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} style={style} title={title} className="chip">{inner}</button>;
  /* ⛔ A CHIP WITH NOWHERE TO GO AND NOTHING TO DO IS NOT A CONTROL.
     Walk rule 13 counted 180 dead controls across the product and most of them
     were this: "Proven", "Person", "Paris", "PROTO.SOL.CORE", "Japan" — facts
     rendered as buttons because <button> was the fallback. They look identical
     to the live chips beside them, they take keyboard focus, and a screen
     reader offers them as actions. They are labels, so they are spans. */
  return <span style={style} title={title} className="chip">{inner}</span>;
}

/* ── Button. Pill, filled, no shadow. ────────────────────────────────────── */
/* ⛔ ROUND THREE · THE PRODUCT'S PRIMARY ACTION WAS 3.31:1 ON EVERY ROUTE.
   White on Persimmon. Flagged independently by the trust, premium and seo
   agents, and it is the single most-repeated control in the product.

   ⛔ THE BRAND IS SETTLED AND I HAVE NOT TOUCHED IT. The ground is still
   `--color-brand`, the same #ff4d2e. What moves is the ink ON it, which is a
   composition decision and mine: ink on persimmon measures 5.44:1 where white
   measured 3.31. `--color-brand-deep` was not an option — it is Ink Violet,
   the dark room, not a dark persimmon, so "white on brand-deep" is a different
   button rather than a legible one.

   This is a visible change to the most recognisable control in the product, so
   it is stated here rather than buried: the persimmon is identical, the label
   is no longer white. Reverse by restoring `color: "#fff"` on both lines; the
   3.31 comes back with it. */
export function Btn({
  children, onClick, tone = "ghost", size = "md", href, disabled, title, full, type, id,
}: {
  children: React.ReactNode; onClick?: () => void; tone?: "ghost" | "solid" | "brand" | "quiet" | "danger";
  size?: "sm" | "md" | "lg"; href?: string; disabled?: boolean; title?: string; full?: boolean;
  type?: "button" | "submit";
  /** ⛔ ROUND 25 · J4 · so a control can be named. *The rail's Log out is a
   *  submit button on every page now, and a gate reaching for "the submit
   *  button" gets the way out while it is trying to come in.* */
  id?: string;
}) {
  const h = size === "sm" ? 32 : size === "lg" ? 48 : 40;
  const style: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
    height: h, padding: size === "sm" ? "0 14px" : size === "lg" ? "0 26px" : "0 18px",
    borderRadius: "var(--r-pill)",
    /* ⛔ ROUND ELEVEN · A BUTTON'S LABEL IS BODY TYPE, AND THE SIZE PROP
       CHANGES THE BOX. It was `13 / 14 / 16` — three sizes for one control,
       none of them on a ladder, inside a ternary the gate could not read.
       `sm` and `md` share the rung and differ in height and padding, which is
       what "small" means on a control; `lg` takes the next rung up. */
    fontSize: size === "lg" ? 15 : 13, fontWeight: 600, whiteSpace: "nowrap",
    width: full ? "100%" : undefined,
    cursor: disabled ? "not-allowed" : "pointer",
    transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), transform var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
    ...(disabled
      ? { background: "var(--color-sunk)", color: "var(--color-ink-3)" }
      : tone === "solid" ? { background: "var(--color-ink)", color: "var(--color-paper)" }
      : tone === "brand" ? { background: "var(--color-brand)", color: "var(--color-ink)" }
      : tone === "quiet" ? { background: "transparent", color: "var(--color-ink-2)" }
      : tone === "danger" ? { background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }
      : { background: "var(--color-sunk)", color: "var(--color-ink)" }),
  };
  if (href && !disabled) return <Link href={href} style={style} title={title} className="btn">{children}</Link>;
  /* ⛔ A BUTTON WITH NOTHING BEHIND IT IS A LIE THE WHOLE PRODUCT WAS TELLING.
     Agents found My Work's three actions, the room composer's Send and the two
     buttons that take the money all rendering as live controls with no handler,
     because <button> was the fallback here too. A Btn with no href, no onClick
     and no submit now throws in development rather than shipping — walk rule 13
     catches what reaches a page, and this catches it before it does. */
  /* ⛔ ROUND NINE · THIS GUARD WAS WORSE THAN THE FAULT IT PREVENTED.
     It threw, and a throw in a server component takes the whole route down.
     Four round-two agents hit it independently: 84 of 1,468 brick pages
     returned HTTP 500; typing one character into the Wire's composer destroyed
     the feed; two of the Clerk's four tabs were unreachable; and the Workroom
     had a latent one that only stayed hidden because of which row happened to
     be first. A guard whose failure mode is a blank page teaches people to
     delete the guard.

     It is loud and non-fatal now. The control renders as visibly disabled with
     the reason on it, `console.error` names it in development, and
     `walk` rule 13 remains the real gate — it reads React's own props on every
     rendered route and fails the build for exactly this. Catching it at the
     component was always the belt; the walk is the braces. */
  const inert = !onClick && type !== "submit" && !disabled;
  if (inert && process.env.NODE_ENV !== "production") {
    console.error(`Btn "${String(children)}" has no href, no onClick and is not a submit — it renders as a control that does nothing.`);
  }
  if (inert) {
    return (
      <button type="button" disabled aria-disabled="true" className="btn"
        title={`"${String(children)}" is not wired to anything yet`}
        style={{ ...style, background: "var(--color-sunk)", color: "var(--color-ink-3)", cursor: "not-allowed" }}>
        {children}
      </button>
    );
  }
  return <button id={id} type={type ?? "button"} onClick={onClick} disabled={disabled} style={style} title={title} className="btn">{children}</button>;
}

/* ── Surfaces ────────────────────────────────────────────────────────────── */
export function Panel({
  children, className, pad = true, style, hue, tone, id,
}: {
  children: React.ReactNode; className?: string; pad?: boolean; style?: React.CSSProperties;
  hue?: { room: string; deep?: string }; tone?: "paper" | "sunk" | "dark";
  /** ⛔ ROUND 16 · §J1 · a panel a door lands on needs a name to land on. */
  id?: string;
}) {
  const deep = hue?.deep;
  return (
    <div id={id} className={cx("card", className)} style={{
      padding: pad ? "var(--pad)" : 0,
      background: hue ? hue.room : tone === "sunk" ? "var(--color-sunk)" : tone === "dark" ? "var(--color-brand-deep)" : "var(--color-surface)",
      color: tone === "dark" ? "var(--color-oink)" : undefined,
      /* ⛔ ROUND THREE · ON A COLOURED ROOM THERE IS NO SECOND LIGHTNESS A
         PERSON CAN READ, AND THAT IS A MEASUREMENT, NOT A PREFERENCE.

         These were `deep` mixed 74% and 56% into the room. Worst case across
         the twelve hues: 3.01:1 and 2.23:1 — which is the 3.6:1 cluster four
         agents reported as "secondary prose fails product-wide", and the reason
         the same complaint kept arriving from tabs with nothing else in common.

         I computed every mix before choosing one. 74% → 3.01. 85% → 3.67.
         92% → 4.18. Even 100% only reaches 4.83 (Peach is the worst hue).
         So no percentage clears AA for all twelve, and one agent's "92% clears
         it" was true of one hue and not of the set.

         ⛔ THE DECISION: both inks are `deep`, and on a coloured room the
         hierarchy is carried by SIZE AND WEIGHT rather than by a second
         lightness — which is what `mono` and 19–86 do, cited by three of this
         round's agents for exactly this reason. A quieter line that cannot be
         read is not quieter, it is missing.

         Reverse it by restoring the two `color-mix` values; the fault returns
         with them. */
      ["--room-ink-2" as string]: tone === "dark" ? "var(--color-oink-2)"
        : hue && deep ? deep : "var(--color-ink-2)",
      ["--room-ink-3" as string]: tone === "dark" ? "var(--color-oink-3)"
        : hue && deep ? deep : "var(--color-ink-3)",
      ...style,
    }}>{children}</div>
  );
}

export function PanelHead({ title, right, sub }: { title: React.ReactNode; right?: React.ReactNode; sub?: React.ReactNode }) {
  /* §AA4 · the sub sat on one nowrap line beside the title, so in a 330px rail
     it clipped mid-word — "from your fields and your con…". It wraps under the
     title now when there is not room for both. */
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "16px 20px 10px", flexWrap: "wrap" }}>
      <div style={{ display: "grid", gap: 2, minWidth: 0 }}>
        <span style={{ fontSize: 15, fontWeight: 650, letterSpacing: "-0.02em" }}>{title}</span>
        {sub && <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.35 }}>{sub}</span>}
      </div>
      {right}
    </div>
  );
}

/* ── Headings. Display face for h1, Inter for the rest. ──────────────────── */
export function H({
  level = 2, children, sub, right, display, onDark,
}: { level?: 1 | 2 | 3; children: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode; display?: boolean; onDark?: boolean }) {
  /* ⛔ ROUND ELEVEN · EVERY HEADING IN THE PRODUCT CAME THROUGH HERE AND OFF
     THE DELETED LADDER — `--t-h2: 27px` and `--t-h1: 38px`, which is why 27
     rendered on fourteen of sixteen pages and no `fontSize` in `src/**`
     said so. `h2` takes the `room` rung and `h1`'s clamp is bounded by two
     real rungs, so a heading is on the scale at every width. */
  const size = level === 1 ? "clamp(var(--t-room), 4.4vw, var(--t-hero))" : level === 2 ? "var(--t-room)" : "var(--t-head)";
  const Tag = (`h${level}` as unknown) as React.ElementType;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
      <div style={{ minWidth: 0 }}>
        <Tag className={display ? "display" : undefined} style={{ fontSize: display ? undefined : size, lineHeight: display ? undefined : 1.14, display: "flex", alignItems: "center", gap: 10 }}>
          {level === 2 && <MarkRule tone={onDark ? "var(--color-brand)" : undefined} />}
          {children}
        </Tag>
        {sub && <div style={{ fontSize: 13, color: onDark ? "var(--color-oink-2)" : "var(--color-ink-2)", marginTop: 8, maxWidth: "62ch", lineHeight: 1.5 }}>{sub}</div>}
      </div>
      {right}
    </div>
  );
}

/* ── Refusal. Still printed — but now it is a coloured card, not a rule. ─── */
export function Refusal({ children, label = "What the record cannot say" }: { children: React.ReactNode; label?: string }) {
  return (
    <div style={{ background: "var(--color-sunk)", borderRadius: "var(--r-sm)", padding: "14px 16px", display: "grid", gap: 6 }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 650, color: "var(--color-ink-2)" }}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><circle cx="7" cy="7" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M7 4v4M7 10.2v.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        {label}
      </span>
      <div style={{ fontSize: 13, color: "var(--color-ink-2)", maxWidth: "72ch", lineHeight: 1.55 }}>{children}</div>
    </div>
  );
}

export function Empty({ title, children, hue }: { title: string; children?: React.ReactNode; hue?: { room: string; solid: string } }) {
  return (
    /* ⛔ ROUND 37 · N4 · `data-empty` IS THE HOOK, AND IT EXISTS BECAUSE PROSE IS
       NOT A MODEL. *Driven: `npm run empty` looked for an empty-state SENTENCE
       by pattern, and with the `Empty` deleted from `/projects` the page still
       passed — the Doorway's own fact line says "nobody adds you to a project",
       and `nobody` was in the pattern.* **So the gate asks whether this
       component is mounted, which is the same reason `_shape.ts` made a refusal
       a KIND rather than a sentence: a model legible only as English is not a
       model.** ⚑ *The same reflex as `data-price`, `data-who` and `data-payout`:
       the record can be asked instead of the prose read.* */
    <div data-empty style={{ padding: "44px 20px", textAlign: "center", display: "grid", gap: 10, justifyItems: "center" }}>
      {/* Nothing placed. The mark's own grid, waiting. */}
      <MarkGrid size={52} n={2} filled={[]} tint={hue?.room ?? "var(--color-sunk)"} drop />
      <span style={{ fontSize: 15, fontWeight: 650 }}>{title}</span>
      {children && <div style={{ fontSize: 13, color: "var(--color-ink-3)", maxWidth: "46ch", lineHeight: 1.5 }}>{children}</div>}
    </div>
  );
}

export function Chev({ open, size = 12 }: { open?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden
      style={{ display: "block", flex: "0 0 auto", transform: open ? "rotate(90deg)" : "none", transition: "transform var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)" }}>
      <path d="M4 2.5L8 6L4 9.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Domain mark: the hue plus the code. Used wherever a brick appears. ─── */
export function DomainMark({ id, withName, size = 24, onSolid }: { id: DomainId; withName?: boolean; size?: number; onSolid?: boolean }) {
  const h = DOMAIN_HUE[id];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
      <span className="fig" style={{
        width: size, height: size, borderRadius: "var(--r-xs)",
        /* ⛔ ROUND THREE · `onSolid` PUT A 22%-WHITE WASH OVER THE FIELD'S OWN
           SOLID AND WROTE WHITE ON IT. Measured on /market: CP 2.08:1, TK 2.15,
           DS 2.22, IT 2.36, IN 2.95, SC 3.43, FE 3.48 — the two-letter code that
           IS the field, on the card whose whole picture slot is that field, and
           the twelve hues are a ladder of lightnesses so no single ink crosses
           them. An opaque plate of the hue's own `deep` carries any of the
           twelve, and it reads as a mark rather than as a ghost. */
        background: onSolid ? h.deep : h.room, color: onSolid ? "#fff" : h.deep,
        display: "grid", placeItems: "center", fontSize: below(size, 3), fontWeight: 700, flex: "0 0 auto",
      }}>{id}</span>
      {withName && <span style={{ fontSize: 13, color: "var(--color-ink-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.name}</span>}
    </span>
  );
}

/* v1 alias so pages not yet re-skinned keep compiling */
export const STATE_META = Object.fromEntries(
  Object.entries(STATE_HUE).map(([k, v]) => [k, { label: v.label, rule: v.solid, ink: v.deep, weight: 3 }]),
) as Record<BrickState, { label: string; rule: string; ink: string; weight: number }>;
