"use client";
import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import theme from "../../motion.theme";

/* ⛔ ROUND THREE §17 · RAW DURATIONS AND A RAW EASING IN AN OWNED FILE.
   420ms, 320ms, 360ms and `ease: [0.26, 0.02, 0.23, 0.94]` at three different
   durations, in the component that carries the product's central act. SYSTEM-9
   §④: resolve by NAME from `motion.theme.ts`, never write a raw duration or
   easing — because a number written here is a number that will not move when
   the product's feel is retuned, and retuning centrally is the entire reason
   the theme exists.

   `MotionRoot` already emits the theme as `--motion-ui-*` custom properties on
   the root for exactly this, so a CSS transition and a JS spring resolve to the
   same value. 0.3s and 0.34s become `ui` (0.26); 0.52s becomes `gentle` (0.58);
   420/320/360ms all become the UI transition. Four `borderRadius: 10` become
   `--r-xs`, which is what 10 is. */
const T = theme.transitions;
import { Avatar } from "./Picture";
import { Icon } from "./icons";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* H1 · BOTH PARTIES TICK.
   Two approvals close a job. The holder ticks that it is done as agreed; the
   issuer ticks that it works. Neither may tick for the other and neither closes
   it alone — which is the point: the person who receives the work is the person
   who says it is finished, and the person who did it has to agree that is what
   they handed over.

   The interaction is the like animation raised: the tick fills, kicks, throws a
   ring, and the row it belongs to goes to the confirm colour. It is the same
   grammar because it means the same thing — a person agreeing to something. */

type Side = { handle: string; name: string; at: string | null; note: string | null };
type GateView = {
  may: boolean; tierOk: boolean; contractOk: boolean;
  missing: "tier" | "contract" | "both" | null; tierLabel: string;
};

export function Approve({
  code, waiting, holder, issuer, me, gate,
}: {
  code: string;
  waiting: { holderTicked: boolean; issuerTicked: boolean; waitingOn: "issuer" | "holder" | null; closed: boolean };
  holder: Side | null; issuer: Side; me: string; gate: GateView;
}) {
  const reduced = useReducedMotion();
  const [mine, setMine] = React.useState<Record<"holder" | "issuer", boolean>>({
    holder: waiting.holderTicked, issuer: waiting.issuerTicked,
  });
  const closed = mine.holder && mine.issuer;
  const [disputing, setDisputing] = React.useState(false);

  const rows: { key: "holder" | "issuer"; side: Side | null; verb: string; says: string }[] = [
    { key: "holder", side: holder, verb: "handed it over as agreed", says: "Done as agreed" },
    { key: "issuer", side: issuer, verb: "accepted it", says: "Works for me" },
  ];

  return (
    <div style={{
      borderRadius: "var(--r-card)", overflow: "hidden",
      background: closed ? "var(--color-verified-room)" : "var(--color-surface)",
      transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
    }}>
      <div style={{ padding: "16px 18px 12px", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
          <span style={{
            width: 26, height: 26, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
            background: closed ? "var(--color-verified)" : "var(--color-sunk)",
            color: closed ? "#fff" : "var(--color-ink-3)",
            transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
          }}>
            <Icon name={closed ? "onboarding" : "request"} size={15} />
          </span>
          <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: closed ? "var(--color-verified-deep)" : "var(--color-ink-3)" }}>
            {closed ? "Closed by both parties" : "Two ticks close this"}
          </span>
        </span>
        <span className="fig" style={{ fontSize: 12, color: "var(--color-ink-3)" }}>
          {[mine.holder, mine.issuer].filter(Boolean).length} of 2
        </span>
      </div>

      <div style={{ display: "grid" }}>
        {rows.map(({ key, side, verb, says }) => {
          const on = mine[key];
          const isMe = side?.handle === me;
          return (
            <div key={key} style={{
              display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap",
              padding: "13px 18px", borderTop: "1px solid var(--color-line-2)",
              background: on ? "color-mix(in srgb, var(--color-verified) 7%, transparent)" : undefined,
              transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
            }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
                {side ? <Avatar handle={side.handle} size={30} /> : <span style={{ width: 30, height: 30, borderRadius: "var(--r-xs)", background: "var(--color-sunk)" }} />}
                <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 650 }}>
                    {side ? side.name : "Nobody has taken it"}
                    <span style={{ fontWeight: 450, color: "var(--color-ink-3)" }}> · {key === "holder" ? "the holder" : "the issuer"}</span>
                  </span>
                  <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>
                    {on ? (side?.note ?? `Ticked that they ${verb}`) : `Has not ticked that they ${verb}`}
                    {on && side?.at ? ` · ${side.at}` : ""}
                  </span>
                </span>
              </span>

              {isMe && !on ? (
                <button type="button" onClick={() => setMine((m) => ({ ...m, [key]: true }))}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 9, height: 36, padding: "0 16px",
                    borderRadius: "var(--r-xs)", background: "var(--color-verified)", color: "#fff", fontSize: 13, fontWeight: 700,
                  }}>
                  <Tick on={false} />{says}
                </button>
              ) : (
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 8, height: 36, padding: "0 14px",
                  borderRadius: "var(--r-xs)", fontSize: 12.5, fontWeight: 650,
                  background: on ? "var(--color-verified-room)" : "var(--color-sunk)",
                  color: on ? "var(--color-verified)" : "var(--color-ink-3)",
                  transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
                }}>
                  <Tick on={on} />{on ? "Ticked" : "Waiting"}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* H2 and H3 · what happens when they disagree */}
      {!closed && (
        <div style={{ borderTop: "1px solid var(--color-line-2)", padding: "13px 18px", display: "grid", gap: 10 }}>
          <button type="button" onClick={() => setDisputing((d) => !d)}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, width: "fit-content", fontSize: 12.5, fontWeight: 650, color: "var(--color-ink-2)" }}>
            <span style={{ display: "inline-flex", transform: disputing ? "rotate(90deg)" : "none", transition: "transform var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)" }}>
              <Icon name="split" size={14} />
            </span>
            If you do not agree
          </button>
          <AnimatePresence initial={false}>
            {disputing && (
              <motion.div
                initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
                transition={T.ui}
                style={{ overflow: "hidden" }}
              >
                <div style={{ display: "grid", gap: 10, paddingTop: 2 }}>
                  <div style={{ display: "grid", gap: 7 }}>
                    <Cond ok={gate.tierOk} t={`Operator or above — you are on ${gate.tierLabel}`} />
                    <Cond ok={gate.contractOk} t="A Clerk contract signed on this job" />
                  </div>
                  {gate.may ? (
                    <div style={{ display: "grid", gap: 9, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-verified-room)" }}>
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--color-verified-deep)" }}>You can escalate this to Pantara</span>
                      <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                        Nothing releases in either direction while it runs. A person reads the contract and the criteria and decides.
                        One appeal, to a different reviewer.
                      </span>
                      <Link href="/trust"><span style={{ display: "inline-grid", placeItems: "center", height: 34, padding: "0 15px", borderRadius: "var(--r-xs)", background: "var(--color-ink)", color: "var(--color-paper)", fontSize: 12.5, fontWeight: 700 }}>Escalate {code}</span></Link>
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: 9, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                      <span style={{ fontSize: 13.5, fontWeight: 700 }}>Pantara cannot decide this one</span>
                      <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                        {gate.missing === "both" && "Escalation needs Operator and a signed contract. This job has neither, so there is nothing here to read and no cover to draw on."}
                        {gate.missing === "tier" && "There is a signed contract on this job, but escalation is an Operator feature. Think of it as the protection you buy before you need it."}
                        {gate.missing === "contract" && "You are on Operator, but nothing was signed on this job. Without a contract there is no agreed test to decide against."}
                        {" You can report the other party, and settle the work between yourselves."}
                      </span>
                      <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <Link href="/trust"><span style={{ display: "inline-grid", placeItems: "center", height: 34, padding: "0 15px", borderRadius: "var(--r-xs)", background: "var(--color-ink)", color: "var(--color-paper)", fontSize: 12.5, fontWeight: 700 }}>Report it</span></Link>
                        {!gate.tierOk && <Link href="/premium"><span style={{ display: "inline-grid", placeItems: "center", height: 34, padding: "0 15px", borderRadius: "var(--r-xs)", background: "var(--color-brand)", color: "#fff", fontSize: 12.5, fontWeight: 700 }}>What Operator covers</span></Link>}
                        {!gate.contractOk && <Link href="/clerk"><span style={{ display: "inline-grid", placeItems: "center", height: 34, padding: "0 15px", borderRadius: "var(--r-xs)", background: "var(--color-surface)", color: "var(--color-ink-2)", fontSize: 12.5, fontWeight: 700 }}>Sign one next time</span></Link>}
                      </span>
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                        A report is recorded and read by a person. It can restrict or remove a member on a pattern. It will not move money.
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function Cond({ ok, t }: { ok: boolean; t: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 9, fontSize: 12.5 }}>
      <span style={{
        width: 18, height: 18, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center", flex: "0 0 auto",
        background: ok ? "var(--color-verified)" : "var(--color-sunk)", color: ok ? "#fff" : "var(--color-ink-4)",
      }}>
        {ok
          ? <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden><path d="M2.4 6.2l2.5 2.5L9.6 3.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          : <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden><path d="M3.2 3.2l5.6 5.6M8.8 3.2L3.2 8.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>}
      </span>
      <span style={{ color: ok ? "var(--color-ink)" : "var(--color-ink-3)" }}>{t}</span>
    </span>
  );
}

/** The tick, at the standard of the like: it fills, kicks, and throws a ring. */
function Tick({ on }: { on: boolean }) {
  const reduced = useReducedMotion();
  return (
    <span style={{ position: "relative", display: "grid", placeItems: "center", width: 16, height: 16 }}>
      <AnimatePresence>
        {on && !reduced && (
          <motion.span key="ring" aria-hidden
            initial={{ opacity: 0.6, scale: 0.5 }} animate={{ opacity: 0, scale: 2.6 }} exit={{ opacity: 0 }}
            transition={T.gentle}
            style={{ gridArea: "1 / 1", width: 16, height: 16, borderRadius: "var(--r-xs)", border: "2px solid currentColor" }}
          />
        )}
      </AnimatePresence>
      {/* ⛔ 9V · A THREE-KEYFRAME KICK CANNOT TAKE A SPRING, AND THIS ONE DID —
          SO IT NEVER RAN. Motion, in the browser console: *"Only two keyframes
          currently supported with spring and inertia animations. Trying to
          animate 1,1.34,1."* `T.ui` carries `stiffness` and `damping`, so
          Motion refused the animation outright and the tick on **the product's
          most important act — ticking a job** — has been landing with no kick
          at all. Nothing broke, nothing logged in a gate, and the surface
          looked finished.

          ⚑ It is a TWEEN now, on the same duration and easing the two other
          copies of this kick already use (`react.tsx`, `Working.tsx`) — which
          is why those two always worked and this one never did. A single
          product-wide mechanism with three call sites and one of them silently
          dead is the thing `provenance.mjs` cannot see: it checks that a source
          is NAMED, not that the animation RUNS. */}
      <motion.span animate={reduced ? {} : { scale: on ? [1, 1.34, 1] : 1 }}
        transition={{ duration: T.ui.duration, ease: T.ui.ease }}
        style={{ gridArea: "1 / 1", display: "grid", placeItems: "center" }}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <rect x="0.9" y="0.9" width="12.2" height="12.2" rx="3.6" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" />
          <path d="M4 7.2l2.1 2.1L10 5.2" fill="none" stroke={on ? "var(--color-verified-room)" : "currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </motion.span>
    </span>
  );
}
