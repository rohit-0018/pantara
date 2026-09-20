"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Btn, Label, MemberName } from "./prim";
import {
  type Publication, publishSays, readPublished, signalsIn, writePublished,
} from "@/lib/demand";
import type { Brick, DomainId } from "@/lib/types";

/* ─── ROUND 15 · §M8 · SAYING YOU ARE WAITING ────────────────────────────────

   `lib/demand.ts` carries why this exists and why the WAITER publishes rather
   than the issuer. This is the control, and it follows the rule the Network's
   refusal grounds established four commits ago: the consequence is the label.
   It states the number of people it will reach and what it will tell them,
   before the press — including "would reach nobody", which is the answer that
   stops you.

   MOTION SOURCE · Motion's exit-animation pattern, motion://examples/react/
   exit-animation (MotionScore S) — the same disclosure collapse `ActBtn` uses,
   for the same reason: a confirmation that replaces a control in place, rather
   than a toast that arrives from off-screen and takes the reader's eye with
   it. AT REST the control renders complete and the confirmation renders
   nothing; under `prefers-reduced-motion` the two swap instantly.

   ⛔ THE CONFIRMATION IS A DOOR, NOT A SENTENCE. `ActBtn`'s own §N2 rule: a
   thing that was just written has to be readable where it was written. So the
   pill links straight to the market filtered to that field, which is the
   surface the signal actually lands on — and if it is not there, the reader
   finds that out in one click rather than believing a past-tense sentence. */

export function Waiting({ brick, me }: { brick: Brick; me: string }) {
  const reduced = useReducedMotion();
  const [pubs, setPubs] = React.useState<Publication[]>([]);
  const [loaded, setLoaded] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => { setPubs(readPublished()); setLoaded(true); }, []);

  const mine = pubs.find((p) => p.code === brick.code && p.by === me);
  const says = publishSays(brick, me);
  const reachesNobody = says.startsWith("Nobody on the market");

  const set = (next: Publication[]) => { setPubs(next); writePublished(next); };

  if (!loaded) {
    /* ⛔ AT REST THE CONTROL IS THE CONTROL. Rendering a disabled placeholder
       until the store is read would mean the served markup shows a dead button
       on the one surface whose whole subject is controls that do nothing. */
    return (
      <div className="wt-wrap">
        <button type="button" className="wt-go" onClick={() => setOpen(true)}>Say you are waiting</button>
      </div>
    );
  }

  if (mine) {
    return (
      <span className="wt-said">
        <b>You said you are waiting.</b> It is in this field on the market, under your name.
        <Link href={`/market?d=${brick.domain}`}>Open it</Link>
        <button type="button" className="wt-undo" onClick={() => set(pubs.filter((p) => p !== mine))}>
          Take it down
        </button>
      </span>
    );
  }

  return (
    <div className="wt-wrap">
      <button type="button" className="wt-go" onClick={() => setOpen((o) => !o)}>Say you are waiting</button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.26, 0.02, 0.23, 0.94] }}
            style={{ overflow: "hidden" }}
          >
            <div className="wt-ask">
              <Label>What this does</Label>
              <span>{says}</span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Btn size="sm" tone="solid" disabled={reachesNobody}
                  onClick={() => { set([...pubs, { code: brick.code, by: me, at: Date.now() }]); setOpen(false); }}>
                  Say it
                </Btn>
                <Btn size="sm" onClick={() => setOpen(false)}>Not now</Btn>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── The other end of it, on the Market ─────────────────────────────────────

   A signal nobody reading the field would see is not published. This is where
   it lands: the panel sits with the field's own demand figures — open count,
   typical wait, what it settles for — which is exactly the set a person
   deciding whether to take work in this field is already reading.

   ⛔ IT RENDERS ONLY WHERE SOMEBODY SAID SOMETHING. An empty "no demand
   signals" box on each of twelve fields would be twelve places the product
   talks about a feature instead of using it.

   ⚑ AND THE ROW CARRIES THE FACT THE WALL CANNOT. The market already lists the
   job; what it cannot say is that four more jobs are queued behind it and a
   named person is held up. That is the whole of the publication. */

export function WaitingHere({ domain, hue }: { domain: DomainId; hue: string }) {
  const [pubs, setPubs] = React.useState<Publication[]>([]);
  React.useEffect(() => { setPubs(readPublished()); }, []);
  const signals = signalsIn(domain, pubs);
  if (!signals.length) return null;

  return (
    <div className="wt-here" style={{ ["--wt-hue" as string]: hue }}>
      <Label>Somebody is held up here</Label>
      <div style={{ display: "grid", gap: 12 }}>
        {signals.map((s) => (
          <div key={s.brick.code} className="wt-row">
            <Link href={`/brick/${s.brick.code}`}><b>{s.brick.title}</b></Link>
            <span className="wt-fact">
              <MemberName handle={s.by} size={13} squareSize={20} /> is held up by it. Open{" "}
              {s.daysOpen} {s.daysOpen === 1 ? "day" : "days"}
              {s.behind.length > 0 && <>, with {s.behind.length === 1 ? "one job" : `${s.behind.length} jobs`} behind it</>}.
            </span>
            {s.behind.length > 0 && (
              <span className="wt-queue">
                {s.behind.slice(0, 4).map((b) => (
                  <Link key={b.code} href={`/brick/${b.code}`}><i className="fig">{b.code}</i></Link>
                ))}
              </span>
            )}
          </div>
        ))}
      </div>
      {/* ⛔ WHERE IT ACTUALLY WENT, SAID ONCE AND ON THE READING END.
          `ExportSubgraph` set this precedent and `/money` sets it twice: a
          build with no server states that rather than implying one. A reader
          who assumes these signals came from other members would be wrong
          about the one thing this panel is for. */}
      <span className="wt-limit">
        Signals live in your own browser on this build. Yours have not left it, and nobody else&rsquo;s
        are here.
      </span>
    </div>
  );
}
