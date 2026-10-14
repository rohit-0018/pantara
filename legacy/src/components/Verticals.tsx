"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, usePresenceData, useReducedMotion } from "motion/react";
import { useMotionUITheme } from "./motion-ui/ui-theme";
import { Shelf } from "./Room";
import { ActBtn } from "./ActBtn";
import { Btn, Chip, MemberName, DomainMark, Refusal as RefusalNote } from "./prim";
import { SURFACE_HUE } from "@/lib/palette";
import {
  type Ground, type Refusal, consequence, groundLabel, groundsFor, readRefusals,
  refusalFor, standingLabel, tune, writeRefusals,
} from "@/lib/tuning";
import type { Vertical } from "@/lib/network";

/* ─── ROUND 15 · §M8 · THE NETWORK'S REFUSAL, AND WHAT IT TUNES ──────────────

   `lib/tuning.ts` carries why this exists. This is the surface, and it has one
   job: make the consequence of a refusal something you WATCH rather than
   something you are told about afterwards.

   ⛔ WHAT WAS TAKEN FROM NETFLIX AND WHAT WAS REFUSED, because both halves are
   decisions. TAKEN: the consequence is the label — a ground says what it will
   take before you press it, counted against the cards in front of you.
   REFUSED: the panel that closes over a row which looks exactly as it did. On
   that product you press "not interested", a tick appears, and the row is still
   there; whatever happened, happened to a profile you never see. Here the cards
   a ground takes turn over IN FRONT OF YOU, each one naming the ground that
   took it, and each one can be turned back.

   MOTION SOURCE · `usePresenceData`, motion://examples/react/use-presence-data
   (MotionScore A). The example passes a direction through `AnimatePresence
   custom` so the LEAVING slide knows which way it is going. The same API
   carries a different fact here, and it is the fact this line is about: a card
   leaving asks whether it was the one you pressed or one of the others the
   ground took with it. The card you pressed drops where your finger was. The
   others slide aside. ⛔ THE CONSEQUENCE SPREADING IS A MOVEMENT, and that is
   the whole argument against the black box, made in physics rather than copy.

   `mode="popLayout"` is from motion://examples/react/clerk-card-stack
   (MotionScore S) — the leaving face is pulled out of flow so the face
   arriving behind it takes the space without the card jumping.

   ⛔ AT REST every suggestion is fully drawn in the served markup with all
   three faces' content reachable: the live face renders complete, and the two
   others exist only after a press. Under `prefers-reduced-motion` the faces
   swap with no travel at all — the card still turns over, it just does not
   move while it does it.

   ⚑ HIDING DOES NOT BACKFILL, AND THAT IS A CHOICE. `verticals()` cuts to
   twelve on the server and the grounds are held in this browser, so refusing
   three leaves nine rather than pulling three more up from thirteen. Quietly
   topping the shelf back up to twelve would mean a refusal that costs you
   nothing — press it and the same number of strangers is still there — which is
   the black box again, wearing the opposite disguise. The bar says how many
   went, and the number on the shelf goes down.

   ⚑ ONE THING IS APPLIED WITHOUT ANIMATION ON PURPOSE. Grounds refused on an
   earlier visit are read on mount and those cards never render — arriving at
   the page should not mean watching last week's refusals replay. The animation
   is spent on the press, which is the moment a person is asking what just
   happened.                                                                    */

const keyOf = (v: Vertical) => `${v.who}·${v.domain}`;

type Went = "pressed" | "carried";

export function Verticals({ items }: { items: Vertical[] }) {
  const reduced = useReducedMotion();
  const theme = useMotionUITheme();
  const still = !!reduced || theme.minimal;

  const [refusals, setRefusals] = React.useState<Refusal[]>([]);
  const [loaded, setLoaded] = React.useState(false);
  /* what this visit took, so it can turn over in place instead of vanishing */
  const [turned, setTurned] = React.useState<Record<string, { by: Refusal; went: Went }>>({});

  React.useEffect(() => { setRefusals(readRefusals()); setLoaded(true); }, []);

  const commit = (rs: Refusal[]) => { setRefusals(rs); writeRefusals(rs); };

  const { kept } = tune(items, loaded ? refusals : []);
  const live = kept;
  /* a card stays on the shelf while it is turning over, and is gone next load */
  const shown = items.filter((v) => kept.includes(v) || turned[keyOf(v)]);

  const refuse = (v: Vertical, ground: Ground) => {
    const r = refusalFor(v, ground, Date.now());
    const marks: Record<string, { by: Refusal; went: Went }> = { [keyOf(v)]: { by: r, went: "pressed" } };
    for (const x of live) if (x !== v && !turned[keyOf(x)]) {
      /* the same rule the label counted, run again to decide who goes */
      const takes = tune([x], [r]).dropped.length > 0;
      if (takes) marks[keyOf(x)] = { by: r, went: "carried" };
    }
    setTurned((t) => ({ ...t, ...marks }));
    commit([...refusals, r]);
  };

  const lift = (r: Refusal) => {
    commit(refusals.filter((x) => x !== r));
    setTurned((t) => Object.fromEntries(Object.entries(t).filter(([, m]) => m.by !== r)));
  };

  const hiddenNow = loaded ? items.length - kept.length : 0;

  if (!items.length) return null;

  return (
    <Shelf
      id="rooms"
      title="Pairs neither of you searched for"
      sub={
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {/* ⛔ THE ORDER, SAID OUT LOUD. `network.ts` carries the measurement:
              no fit in this record bridges anything, so the shelf states what
              it is actually ranked by rather than implying a hole it has not
              got. §18's own rule, applied to the shelf above it. */}
          {!items.some((v) => v.bridging) && (
            <span>Nobody here bridges anything. These are the ones you share fewest people with.</span>
          )}
          {loaded && refusals.length > 0 && (
            <>
              <span>You hid {hiddenNow}. Take one back:</span>
              {refusals.map((r) => (
                <Chip key={`${r.ground}${r.at}`} onClick={() => lift(r)} tone="quiet" title="Lift this ground">
                  {standingLabel(r)} ✕
                </Chip>
              ))}
            </>
          )}
        </span>
      }
    >
      {shown.map((v) => (
        <div key={keyOf(v)} data-pair={keyOf(v)} data-gone={turned[keyOf(v)] ? "" : undefined}
          style={{ width: 300, flex: "0 0 auto", scrollSnapAlign: "start" }}>
          <Card
            v={v} live={live} still={still} theme={theme}
            gone={turned[keyOf(v)]}
            onRefuse={(g) => refuse(v, g)}
            onLift={() => { const m = turned[keyOf(v)]; if (m) lift(m.by); }}
          />
        </div>
      ))}
      {shown.length === 0 && (
        <div key="none" style={{ width: 420, maxWidth: "100%", flex: "0 0 auto" }}>
          <RefusalNote label="You hid every pair on this shelf">
            Lift a ground above and they come straight back. Nothing was deleted — your grounds sit in
            this browser and you can drop them one at a time.
          </RefusalNote>
        </div>
      )}
    </Shelf>
  );
}

/* ── One card, three faces ─────────────────────────────────────────────────
   live → asking → gone, and only one is mounted at a time. `custom` carries
   how the card went, so the LEAVING live face can read it. */

function Card({
  v, live, still, theme, gone, onRefuse, onLift,
}: {
  v: Vertical; live: Vertical[]; still: boolean;
  theme: ReturnType<typeof useMotionUITheme>;
  gone?: { by: Refusal; went: Went };
  onRefuse: (g: Ground) => void; onLift: () => void;
}) {
  const [asking, setAsking] = React.useState(false);
  const face = gone ? "gone" : asking ? "asking" : "live";
  const spring = { type: "spring" as const, stiffness: theme.transitions.snap.stiffness, damping: theme.transitions.snap.damping };

  return (
    <AnimatePresence mode="popLayout" initial={false} custom={gone?.went ?? "pressed"}>
      {face === "live" && (
        <Face key="live" still={still} spring={spring} bridging={v.bridging}>
          <Head v={v} />
          {v.bridging && <Chip hue={SURFACE_HUE.analyst}>Bridges two clusters</Chip>}
          <div style={{ display: "grid", gap: 5 }}>
            {v.evidence.map((e, i) => (
              <span key={i} style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.4 }}>· {e}</span>
            ))}
          </div>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {v.theirBricks.map((c) => (
              <Link key={c} href={`/brick/${c}`}>
                <span className="fig" style={{ fontSize: 11.5, padding: "3px 9px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)" }}>{c}</span>
              </Link>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
            <ActBtn label="Ask for an introduction" records="your ask, on your record" kind="asks" tone="brand"
              placeholder="Why you want it, in one line"
              done="Asked — it is on your record at their stated price" />
            <Btn size="sm" onClick={() => setAsking(true)}>Not relevant</Btn>
          </div>
        </Face>
      )}

      {face === "asking" && (
        <Face key="asking" still={still} spring={spring}>
          <Head v={v} />
          <span style={{ fontSize: 13, fontWeight: 650 }}>Which part of it is wrong?</span>
          <div style={{ display: "grid", gap: 6 }}>
            {groundsFor(v).map((g) => (
              <button key={g} type="button" className="tn-ground" onClick={() => onRefuse(g)}>
                <b>{groundLabel(v, g)}</b>
                <span>{consequence(live, v, g)}</span>
              </button>
            ))}
          </div>
          <div style={{ marginTop: "auto" }}>
            <Btn size="sm" onClick={() => setAsking(false)}>Keep it</Btn>
          </div>
        </Face>
      )}

      {face === "gone" && gone && (
        <Face key="gone" still={still} spring={spring} sunk>
          <Head v={v} dim />
          <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
            {gone.went === "pressed"
              ? `Hidden on ${standingLabel(gone.by)}. You will not be sent it again.`
              : `${standingLabel(gone.by)} took this one too. You did not press it.`}
          </span>
          <div style={{ marginTop: "auto" }}>
            <Btn size="sm" tone="solid" onClick={onLift}>Put it back</Btn>
          </div>
        </Face>
      )}
    </AnimatePresence>
  );
}

function Head({ v, dim }: { v: Vertical; dim?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", opacity: dim ? 0.62 : 1 }}>
      <MemberName handle={v.who} size={13} squareSize={26} />
      <DomainMark id={v.domain} size={26} />
    </div>
  );
}

/* The leaving face reads `custom` off the presence context — the example's own
   pattern, with a fact instead of a direction. A `forwardRef` is what
   `popLayout` needs to hold the element while it measures. */
const Face = React.forwardRef(function Face(
  { children, still, spring, bridging, sunk }: {
    children: React.ReactNode; still: boolean;
    spring: { type: "spring"; stiffness: number; damping: number };
    bridging?: boolean; sunk?: boolean;
  },
  ref: React.Ref<HTMLDivElement>,
) {
  const went = usePresenceData() as Went | null;
  const out = still
    ? { opacity: 0 }
    : went === "carried"
      ? { opacity: 0, x: -22 }      /* it went with the ground, sideways */
      : { opacity: 0, y: 16 };      /* you pressed this one, so it drops */

  return (
    <motion.div
      ref={ref}
      initial={still ? { opacity: 0 } : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, x: 0, y: 0, transition: spring }}
      exit={{ ...out, transition: spring }}
      style={{
        padding: 18, borderRadius: "var(--r-card)",
        background: sunk ? "var(--color-sunk)" : bridging ? SURFACE_HUE.analyst.room : "var(--color-surface)",
        display: "grid", gap: 12, height: "100%", alignContent: "start",
      }}
    >
      {children}
    </motion.div>
  );
});
