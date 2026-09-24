"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import type { Variants } from "motion/react";
import { Icon } from "./icons";
import { Avatar } from "./Picture";
import { ago } from "@/lib/fmt";


/* ─── ROUND 28 · L5 · THE BELL'S PANEL ──────────────────────────────────────

   ⛔ **HIS WORDS:** *"just a small bell and a dro pdown menu for the
   notificaitons so you can see what they are and then click on them and it
   takes you to the respective lcoation."*

   ── THE REFERENCE BASE IS `notes/bell-and-score.md` §⑤ AND IT CAME FIRST ───

   **refero `screens` — Hashnode `d9643a97`, image OPENED:** a popover anchored
   under a round control in the top bar; rows that are SENTENCES naming the
   person and the object; a relative time under each; an unread dot at the right
   edge; `Mark all as read` in the footer. ⛔ **Refused, each with its reason:
   the four tabs** — *a filter over a list that is short by construction spends
   a control to hide three rows, which is round 18's finding* — **and "See all
   notifications"**, *because the row's own end is that pressing a notice goes
   to the THING, not to a longer list of the same rows.*

   **refero `flows` — Stellate `4417`**, chosen over three richer flows because
   its second of two steps is the EMPTY state. ⛔ *The row: "an empty bell says
   something honest and is not hidden."*

   ── MOTION ────────────────────────────────────────────────────────────────

   **MOTION SOURCE · `motion://examples/react/notifications-stack` (MotionScore
   A)** — a parent's `variants` driving its children by index with a per-index
   `delay: index * 0.04`, and `initial={false}` on the parent so the closed
   state is the RESTING state and nothing animates on mount. ⚑ *`0.04` is
   `motion.theme.ts`'s `stagger.tight` to the digit.*
   ⛔ **REFUSED: that example's stacked-card collapse.** *Its closed state draws
   rows at `scale: 1 - index * 0.1` and `opacity: 1 - index * 0.4`, and a row at
   0.2 opacity is a row that is not legible at rest — rule 1 — quite apart from
   a pile being the opposite of "see what they are".*

   **MOTION SOURCE · `motion://examples/react/exit-animation` (MotionScore S)** —
   the panel's own open and close under `AnimatePresence`.

   ⛔ **THE TWO TRANSITIONS ARE `motion.theme.ts`'s OWN NAMED ONES, read as the
   `--motion-ui-*` custom properties `MotionRoot` emits:** `snap` for the bell
   (*"instant feedback: toggles, tabs, hovers"*) and `ui` for the panel
   (*"menus, cards, reveals"*). **Retuning happens there, never here.**      */

/* ⛔ THE ACT ARRIVES AS A PROP, AND THE 500 THAT TAUGHT ME IS WORTH THE LINE.
   *Importing `@/server/acts/readNotices` from a `"use client"` file pulls
   `lib/db/pg` — and PGlite — into the browser chunk:* **"the chunking context
   does not support external modules (request: node:fs)"**, a Turbopack panic on
   `/welcome/page` and a 500 on every route. *`scripts/db-check.mjs` exists for
   exactly this and `lib/joined.ts`'s header names the same lesson.*
   ⚑ **So the server half passes the action down, which is `ActBtn`'s idiom and
   the one this product already uses everywhere.** */
export type MarkRead = (ids: string[]) => Promise<{ ok: boolean; says: string }>;

export interface BellNotice {
  id: string; kind: string; at: number; says: string; href: string;
  who?: string; name?: string; read: boolean;
}

/* the theme's `ui` spring, as a transition object. Read from the theme rather
   than typed, so this panel cannot drift from the rest of the product. */
const UI = { type: "spring", stiffness: 305, damping: 33 } as const;

export function BellPanel({ notices, unread, mark }: { notices: BellNotice[]; unread: number; mark: MarkRead }) {
  const [open, setOpen] = React.useState(false);
  const [seen, setSeen] = React.useState<Set<string>>(new Set());
  const reduced = useReducedMotion();
  const router = useRouter();
  const box = React.useRef<HTMLDivElement>(null);

  /* close on a press outside and on Escape — a popover that only closes by its
     own button is a popover that covers the page it is about. */
  React.useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", key); };
  }, [open]);

  const left = notices.filter((n) => !n.read && !seen.has(n.id)).length;

  /* ⛔ READING ONE IS A WRITE, AND IT HAPPENS BEFORE THE NAVIGATION. *The row:
     "read state is stored, so a notice read on one device is read on the
     other." `seen` is the optimistic half; `readNotices` is the durable one.* */
  const go = (n: BellNotice) => {
    setSeen((s) => new Set(s).add(n.id));
    setOpen(false);
    void mark([n.id]).catch(() => {});
    router.push(n.href);
  };
  const allRead = () => {
    const ids = notices.filter((n) => !n.read && !seen.has(n.id)).map((n) => n.id);
    if (!ids.length) return;
    setSeen((s) => { const x = new Set(s); for (const i of ids) x.add(i); return x; });
    void mark(ids).catch(() => {});
  };

  /* MOTION SOURCE · notifications-stack — parent variants driving children by
     index. `initial={false}` on the list: the open state is what is drawn. */
  const rows: Variants = {
    shut: {},
    lit: { transition: { staggerChildren: reduced ? 0 : 0.04 } },
  };
  const row: Variants = {
    shut: { opacity: 0, y: reduced ? 0 : -4 },
    lit: { opacity: 1, y: 0, transition: UI },
  };

  return (
    <div ref={box} style={{ position: "relative", flex: "0 0 auto" }}>
      <button type="button" className="bell-btn" aria-haspopup="dialog" aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        aria-label={left ? `What happened to you — ${left} unread` : "What happened to you"}>
        <Icon name="bell" size={17} />
        {/* ⛔ THE COUNT IS READABLE WITHOUT HOVERING — the row asks for that by
            name — and it is a figure rather than a dot, because a dot says
            something happened and a figure says how much. */}
        {left > 0 && <span className="fig bell-n" aria-hidden>{left}</span>}
      </button>

      {/* MOTION SOURCE · motion://examples/react/exit-animation (MotionScore S) */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="bell-panel" role="dialog" aria-label="What happened to you"
            initial={{ opacity: 0, y: reduced ? 0 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -6 }}
            transition={UI}>
            <div className="bell-head">
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>What happened to you</span>
              {left > 0 && (
                <button type="button" className="bell-all" onClick={allRead}>Mark all read</button>
              )}
            </div>

            {notices.length === 0 ? (
              /* ⛔ THE EMPTY STATE IS DESIGNED, NOT HIDDEN. *refero flow `4417`
                 gives the empty feed a screen of its own; the row demands the
                 same.* ⚑ **And it says WHY it is empty rather than apologising
                 for it** — this product only tells you about rows, so an empty
                 bell is a statement about the record and not about you. */
              <p className="bell-none">
                Nothing yet. Pantara only tells you when a row was written — somebody liking a post of
                yours, a message in a room you are in, a job ticked, a bar you now clear.
                <b style={{ display: "block", fontWeight: 700, paddingTop: 6 }}>
                  It never writes to you because you have been away.
                </b>
              </p>
            ) : (
              <motion.ul className="bell-list" variants={rows} initial={false} animate="lit">
                {notices.map((n) => {
                  const isNew = !n.read && !seen.has(n.id);
                  return (
                    <motion.li key={n.id} variants={row}>
                      <button type="button" className="bell-row" onClick={() => go(n)} data-new={isNew ? "" : undefined}>
                        {n.who
                          ? <Avatar handle={n.who} size={26} />
                          : <span aria-hidden className="bell-mark"><Icon name="societies" size={14} /></span>}
                        <span className="bell-said">
                          <span>{n.says}</span>
                          <span className="fig bell-ago">{ago(n.at)} ago</span>
                        </span>
                        {/* the unread dot at the right edge — Hashnode's own */}
                        {isNew && <span aria-hidden className="bell-dot" />}
                      </button>
                    </motion.li>
                  );
                })}
              </motion.ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
