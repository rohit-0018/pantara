"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useMotionUITheme } from "./motion-ui/ui-theme";
import { Label, MemberName } from "./prim";
import { TIMING_LABEL } from "@/lib/types";
import {
  type Acceptance, type Offer, consequencesOf, readAccepted, writeAccepted,
} from "@/lib/offers";
import type { Brick } from "@/lib/types";

/* ─── ROUND 15 · §M8 · THE ACCEPTANCE EVENT, ON THE ISSUER'S OWN JOB ─────────

   `lib/offers.ts` carries why an offer is a row and why the fourth consequence
   is the point. This is the desk: the offers on a job you issued, and ONE
   terminal decision over the set of them.

   ⛔ THE DECISION IS OVER THE SET, NOT OVER A CARD. Every product in this shape
   puts Accept and Decline on each row, which quietly says you may decline three
   and leave the fourth open — and that is exactly the thing the spec's "one
   terminal decision" forbids. There is one control per offer and it is Accept;
   declining is what accepting somebody else DOES, and the confirmation names
   the people it does it to, by name, before you press.

   ⛔ AND THE EVENT SURVIVES THE PRESS. After it fires, the desk is not a
   cleared list — it is the event: what you decided, when, and the four things
   it did, each with the same figures the confirmation showed. The three closed
   offers stay on it with the reason written on them. A receipt that says less
   than the confirmation is a receipt written to get past somebody.

   MOTION SOURCE · `AnimatePresence` with `mode="wait"`, Motion's exit-animation
   pattern at motion://examples/react/exit-animation (MotionScore S): the list
   leaves before the event arrives, so the two never overlap and the swap reads
   as one thing becoming another rather than as a panel growing. AT REST the
   list renders complete in the served markup; under `prefers-reduced-motion`
   the swap is instant. */

export function OfferDesk({ brick, offers }: { brick: Brick; offers: Offer[] }) {
  const reduced = useReducedMotion();
  const theme = useMotionUITheme();
  const still = !!reduced || theme.minimal;
  const [accepted, setAccepted] = React.useState<Acceptance[]>([]);
  const [asking, setAsking] = React.useState<string | null>(null);
  /* ⛔ ONE LINE FOR THE PEOPLE THE DECISION LANDS ON AND WHO ARE NOT IN IT.
     Optional, because a forced reason is a template; offered, because "we went
     another way" with no sender is the black box this round keeps finding. */
  const [reason, setReason] = React.useState("");

  React.useEffect(() => { setAccepted(readAccepted()); }, []);

  if (!offers.length) return null;

  const done = accepted.find((a) => a.code === brick.code);
  const taken = done ? offers.find((o) => o.id === done.offer) : null;
  const spring = { duration: still ? 0 : 0.26, ease: [0.26, 0.02, 0.23, 0.94] as const };

  const accept = (o: Offer) => {
    const next: Acceptance = {
      offer: o.id, code: brick.code, at: Date.now(),
      closed: offers.filter((x) => x.id !== o.id).map((x) => x.id),
      reason: reason.trim() || undefined,
    };
    const all = [...accepted.filter((a) => a.code !== brick.code), next];
    setAccepted(all);
    writeAccepted(all);
    setAsking(null);
  };

  return (
    <div className="of-desk">
      <AnimatePresence mode="wait" initial={false}>
        {taken ? (
          <motion.div key="event" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
            <Event brick={brick} offer={taken} offers={offers} at={done!.at} reason={done!.reason} />
          </motion.div>
        ) : (
          <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}
            style={{ display: "grid", gap: 12 }}>
            <Label>
              {offers.length === 1 ? "One person has offered to fill this" : `${offers.length} people have offered to fill this`}
            </Label>
            <span className="of-rule">
              You get one decision here. Taking one of them closes the rest, and the only thing they
              hear is whatever line you leave for them.
            </span>
            {offers.map((o) => (
              <div key={o.id} className="of-row">
                <div className="of-head">
                  <MemberName handle={o.from} size={13} squareSize={24} />
                  <span className="of-price fig">£{o.gbp.toLocaleString("en-GB")}</span>
                </div>
                <span className="of-terms">
                  {TIMING_LABEL[o.when]} · {o.days} days · {o.verified} confirmed in this field · standing {o.standing}
                </span>
                {/* ⛔ §M5 · AN ENGAGEMENT SAYS SO BEFORE ITS PRICE IS READ.
                    Its figure is bigger than every other offer on the page
                    because it is buying more, and a reader comparing four
                    prices without knowing that is being misled by a column. */}
                {o.with.length > 0 && (
                  <span className="of-eng">
                    <b>One engagement, {o.with.length + 1} jobs</b>
                    <i>{o.split.map((x) => `${x.code} £${x.gbp.toLocaleString("en-GB")}`).join(" · ")}</i>
                  </span>
                )}
                <span className="of-note">&ldquo;{o.note}&rdquo;</span>
                <button type="button" className="of-go" onClick={() => setAsking(asking === o.id ? null : o.id)}>
                  Accept this one
                </button>
                <AnimatePresence initial={false}>
                  {asking === o.id && (
                    <motion.div
                      initial={still ? { height: "auto" } : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={still ? { height: 0 } : { height: 0, opacity: 0 }}
                      transition={spring} style={{ overflow: "hidden" }}
                    >
                      <div className="of-ask">
                        <Label>What this does, in one transaction</Label>
                        <ol className="of-cons">
                          {consequencesOf(o, brick, offers, reason).map((c) => (
                            <li key={c.what}><b>{c.what}</b><span>{c.detail}</span></li>
                          ))}
                        </ol>
                        {offers.length > 1 && (
                          <label className="of-reason">
                            <span>One line for the others, if you have one</span>
                            <input value={reason} onChange={(e) => setReason(e.target.value)}
                              placeholder="Why this one, in a sentence" maxLength={140} />
                          </label>
                        )}
                        <div className="of-btns">
                          <button type="button" className="of-yes" onClick={() => accept(o)}>Yes, accept it</button>
                          <button type="button" className="of-no" onClick={() => setAsking(null)}>Not yet</button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Event({ brick, offer, offers, at, reason }: {
  brick: Brick; offer: Offer; offers: Offer[]; at: number; reason?: string;
}) {
  const closed = offers.filter((o) => o.id !== offer.id);
  const when = new Date(at).toLocaleString("en-GB", {
    day: "numeric", month: "long", hour: "2-digit", minute: "2-digit",
  });
  return (
    <div className="of-event">
      <Label>The acceptance</Label>
      <span className="of-when">
        You accepted <MemberName handle={offer.from} size={13} squareSize={22} noLink /> on {when}. It was one
        press, and it did four things.
      </span>
      <ol className="of-cons">
        {consequencesOf(offer, brick, offers, reason).map((c) => (
          <li key={c.what}><b>{c.what}</b><span>{c.detail}</span></li>
        ))}
      </ol>
      {closed.length > 0 && (
        <div className="of-closed">
          <Label>Closed by the same press</Label>
          {closed.map((o) => (
            <span key={o.id} className="of-closed-row">
              <MemberName handle={o.from} size={13} squareSize={20} />
              <i>
                £{o.gbp.toLocaleString("en-GB")} · {o.days} days —{" "}
                {reason ? <>closed, and they were told: &ldquo;{reason}&rdquo;</> : <>closed when {brick.code} went elsewhere</>}
              </i>
            </span>
          ))}
        </div>
      )}
      <span className="of-limit">
        Written in this browser on this build, which is where the hold and the clock live too.{" "}
        <Link href={`/money/pending`}>What is held</Link>
      </span>
    </div>
  );
}
