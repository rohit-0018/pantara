"use client";
import * as React from "react";
import { FigText } from "./draw";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Avatar } from "./Picture";
import { Tally } from "./react";

/* FOLLOW — THE MECHANISM.
   Research: SAVEE (refero 6f686caa) gives the resting shape — one pill that
   reads Follow, and Following with a tick once you have, sitting under the name
   with the counts on a single ruled line beneath. Coinbase (7c063e97) and
   Rarible (a4685e48) give the card form: avatar, name, follower count, and the
   follow control on the card itself rather than a page away. Threads (951df1d9)
   gives the preview.

   The event: you follow somebody. The answer: the button morphs, the count
   swaps, and your own square slides into the FRONT of the follower row — the
   row is the receipt, so the row has to move. */

export function Follow({
  handle, me, initial, count, followers,
}: {
  handle: string; me: string; initial: boolean; count: number; followers: string[];
}) {
  const reduced = useReducedMotion();
  const [on, setOn] = React.useState(initial);
  const n = count + (on && !initial ? 1 : 0) - (!on && initial ? 1 : 0);
  const row = React.useMemo(() => {
    const base = followers.filter((h) => h !== me).slice(0, 7);
    return on ? [me, ...base].slice(0, 8) : base.slice(0, 8);
  }, [on, followers, me]);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
      <button type="button" onClick={() => setOn((v) => !v)} aria-pressed={on}
        style={{
          display: "inline-flex", alignItems: "center", gap: 8, height: 40, padding: "0 20px",
          borderRadius: "var(--r-sm)", fontSize: 14, fontWeight: 700,
          /* ⛔ white on Persimmon is 3.31:1 at 14px. The brand ground is
             untouched — it is the primary action on this page — and the ink on
             it is the one the rest of the product already uses on brand. */
          background: on ? "var(--color-sunk)" : "var(--color-brand)",
          color: on ? "var(--color-ink-2)" : "var(--color-ink)",
          transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
        }}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={on ? "on" : "off"}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.26, 0.02, 0.23, 0.94] }}
            style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
          >
            {on && (
              <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden>
                <path d="M2.6 6.8l2.7 2.7 5.1-5.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {on ? "Following" : "Follow"}
          </motion.span>
        </AnimatePresence>
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <AnimatePresence mode="popLayout" initial={false}>
            {row.map((h, i) => (
              <motion.span key={h} layout
                initial={reduced ? false : { opacity: 0, scale: 0.5, x: -14 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.5, x: -14 }}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                style={{ marginLeft: i ? -9 : 0, zIndex: row.length - i, display: "block", borderRadius: "var(--r-xs)", outline: "2px solid var(--color-paper)" }}
              >
                <Avatar handle={h} size={26} />
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
        <Link href={`/record/${handle}/followers`} style={{ display: "inline-flex", alignItems: "baseline", gap: 6 }}>
          <Tally value={n} size={14} weight={700} tone="var(--color-ink)" />
          <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>followers</span>
        </Link>
      </div>
    </div>
  );
}

/** The key-info line. SAVEE's rule: one row, figures separated by a hairline. */
export function KeyLine({
  figures,
}: { figures: { value: string; label: string; href?: string; absent?: boolean }[] }) {
  return (
    <div className="noscroll fade-x" data-scroller style={{ display: "flex", overflowX: "auto", paddingBottom: 2, paddingRight: 30 }}>
      {figures.map((f, i) => {
        const inner = (
          <span style={{ display: "grid", gap: 2, padding: "0 18px", flex: "0 0 auto", borderLeft: i ? "1px solid var(--color-line)" : undefined }}>
            {/* ⛔ 9V V-F1 · the key line is ten figures the record is read FOR,
                and it rendered ten strings. `FigText` routes the numeric ones to
                `SpringNum` and leaves the rest exactly as they are — "14mo"
                keeps its unit, an absent figure keeps its dash. */}
            <FigText value={f.value} size={f.absent ? 14 : 19} weight={700} className="fig"
              tone={f.absent ? "var(--color-ink-3)" : "var(--color-ink)"}
              style={{ letterSpacing: "-0.03em", lineHeight: 1.3 }} />
            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", whiteSpace: "nowrap" }}>{f.label}</span>
          </span>
        );
        return f.href
          ? <Link key={f.label} href={f.href} className="keyfig" style={{ flex: "0 0 auto" }}>{inner}</Link>
          : <span key={f.label} style={{ flex: "0 0 auto" }}>{inner}</span>;
      })}
    </div>
  );
}

/** One person in a follower list. Coinbase/Rarible's card: who, what they have
    finished, and the control on the card rather than a page away. */
export function FollowRow({
  handle, me, initial, name, bio, standing, confirmed, followers,
}: {
  handle: string; me: string; initial: boolean; name: string; bio: string;
  standing: string; confirmed: number; followers: number;
}) {
  const reduced = useReducedMotion();
  const [on, setOn] = React.useState(initial);
  const isMe = handle === me;
  return (
    <div className="hoverable" style={{
      background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 16,
      display: "grid", gap: 12, alignContent: "start", height: "100%",
    }}>
      <Link href={`/record/${handle}`} style={{ display: "flex", gap: 11, alignItems: "center", minWidth: 0 }}>
        <Avatar handle={handle} size={38} />
        <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
          <span style={{ fontSize: 14.5, fontWeight: 700, letterSpacing: "-0.02em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
          <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>@{handle}</span>
        </span>
      </Link>
      {bio && <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{bio}</span>}
      <div style={{ display: "flex", gap: 14, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <span style={{ display: "flex", gap: 12, fontSize: 11.5, color: "var(--color-ink-3)" }}>
          <span><b className="fig" style={{ color: "var(--color-ink)" }}>{standing}</b> standing</span>
          <span><b className="fig" style={{ color: "var(--color-ink)" }}>{confirmed}</b> confirmed</span>
          <span><b className="fig" style={{ color: "var(--color-ink)" }}>{followers}</b> followers</span>
        </span>
        {!isMe && (
          <button type="button" onClick={() => setOn((v) => !v)} aria-pressed={on}
            style={{
              height: 32, padding: "0 15px", borderRadius: 10, fontSize: 12.5, fontWeight: 700,
              background: on ? "var(--color-sunk)" : "var(--color-ink)",
              color: on ? "var(--color-ink-2)" : "var(--color-paper)",
              transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
            }}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={on ? "on" : "off"}
                initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.26, 0.02, 0.23, 0.94] }}
                style={{ display: "block" }}
              >{on ? "Following" : "Follow"}</motion.span>
            </AnimatePresence>
          </button>
        )}
      </div>
    </div>
  );
}
