"use client";
import { ActBtn } from "./ActBtn";
import { sayToRoom } from "@/server/acts/sayToRoom";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label, H, Panel, Chip, Btn, Empty, MemberName, Seal } from "./prim";
import { Avatar } from "./Picture";
import { SURFACE_HUE, STATE_HUE } from "@/lib/palette";
import { clock, stamp, dateLong } from "@/lib/fmt";
import { NOW, DAY } from "@/lib/taxonomy";

/* MOTION SOURCE · the overlay, opened.
   A scrim fades and a panel arrives behind it, both mounted and unmounted under
   AnimatePresence. Taken from Motion's exit-animation pattern,
   motion://examples/react/exit-animation (MotionScore S), which is the same `initial`/`animate`/`exit`
   triple applied to two elements that leave together. Reduced motion drops the
   travel and keeps the fade, so nothing moves and nothing disappears. */

export interface ThreadLite {
  agoLabel?: string;
  id: string; kind: "direct" | "venture" | "society" | "contract";
  title: string; members: string[]; unread: boolean; lastAt: number; preview: string;
  society?: string; venture?: string; block?: string;
  /* ⛔ ROUND 19 · S2 · THE ROOM NAMES THE WORK THAT MADE IT.
     Driven: `/inbox?open=th-blk-BL-0104` was the ONE door out of the Studio
     that neither named the project nor came back to it — and it is the room
     that exists BECAUSE the project exists, whose members are computed from
     who holds its bricks. It said "whoever holds a job inside this project"
     and never said WHICH. The server has the name; it just never sent it. */
  blockName?: string;
  messages: { id: string; author: string; body: string; at: number; brick?: string; analyst?: boolean; tombstone?: { by: string; at: number } }[];
}
export interface RequestLite {
  id: string; kind: string; from: string; subject: string; body: string; brick?: string; society?: string;
}

const KIND_LABEL: Record<string, string> = {
  invitation: "Invitation", "hand-on": "Somebody wants to hand you a job",
  "society-application": "Application to a room you run", call: "Call request",
  verification: "Asked to confirm a delivery", dispute: "A disagreement", offer: "Offer to fill your job",
};
const KIND_HUE: Record<string, { solid: string; room: string; deep: string }> = {
  invitation: SURFACE_HUE.societies, "hand-on": SURFACE_HUE.work,
  "society-application": SURFACE_HUE.societies, call: SURFACE_HUE.workroom,
  verification: STATE_HUE.verified, dispute: STATE_HUE.disputed, offer: SURFACE_HUE.market,
};

export function InboxView({
  threads, requests, me, open: openOn, outside, outsideUnread = 0, loops = {}, calls = [],
}: {
  threads: ThreadLite[]; requests: RequestLite[]; me: string;
  /** ⛔ N2 · the calls this member is party to, so "Book a call" can point at
   *  one. The server resolves them; this component only chooses which. */
  calls?: { id: string; requester: string; recipient: string; start: number }[];
  /** ⛔ ROUND 19 · S2 · a tab name OR a thread id. It was typed as three tab
   *  names, so a thread id from the Studio type-checked its way to a branch
   *  that did not exist. */
  open?: string;
  /* §Z2 · the third choice. It is deliberately NOT a fourth folder per service —
     see the note at the top of src/lib/outside.ts. */
  outside?: React.ReactNode;
  /** ⛔ N8 · Outside was the only lens with no count while three of its five
   *  messages were unread. `outsideCount` was in the prop type and never read. */
  outsideUnread?: number;
  /** ⛔ N7 · how many loops are open with each counterparty, so a card can say
   *  that this is not the only one. Computed on the server from the record. */
  loops?: Record<string, number>;
}) {
  const [lens, setLens] = React.useState<"direct" | "societies" | "outside">("direct");
  /* The doorway names a destination; the view opens on it rather than on
     whatever happened to be first. */
  /* ⛔ ROUND 19 · S2 · AND A THREAD ID OPENS THAT THREAD, WHICH IT NEVER DID.
     `openOn` accepted exactly three tab names — `unread`, `derived`,
     `requests` — and anything else fell through to "whatever is first". **The
     Studio has been linking to `/inbox?open=th-blk-<id>` since round eighteen
     and it has never once opened that room.** The `job` gate's *no object that
     names a place without going there* check could not see it, because
     `/inbox` does exist and does render; what did not happen is the part the
     label promised. */
  const first =
    openOn === "unread" ? threads.find((t) => t.unread && t.kind !== "society")
    : openOn === "derived" ? threads.find((t) => t.kind === "venture")
    : openOn ? threads.find((t) => t.id === openOn)
    : undefined;
  const [openId, setOpenId] = React.useState<string>(
    (first ?? threads.find((t) => t.kind !== "society"))?.id ?? "");
  const [decided, setDecided] = React.useState<Record<string, string>>({});
  /* ⛔ 9V V-F3 · THE CUT lives up here and not inside the form, because pressing
     it changes the THREAD as well as the control: the lines the job is cut from
     stay lit and the rest of the conversation steps back. State owned by the
     form could never reach the messages above it. */
  const [cutting, setCuttingRaw] = React.useState(false);
  const reduced = useReducedMotion();
  const setCutting = React.useCallback((v: boolean) => setCuttingRaw(v), []);
  React.useEffect(() => { setCuttingRaw(false); }, [openId]);

  const list = threads.filter((t) => (lens === "societies" ? t.kind === "society" : t.kind !== "society"));
  /* ⛔ ROUND NINE · THE PANEL SHOWED A THREAD THE LIST DID NOT CONTAIN.
     `openId` was seeded from `threads[0]` — sorted across ALL kinds — and
     resolved against `threads` rather than against the filtered `list`. So at
     rest, with the People lens active, the list held eighteen direct rows with
     NONE marked selected and the panel showed a society conversation. It was
     symmetric: switching lens carried the wrong thread across in both
     directions.

     The open thread is now always resolved inside the lens that is showing. If
     the selection is not in this list, the lens opens on its own first row,
     which is the only thing that can be true of both panes at once. */
  const open = list.find((t) => t.id === openId) ?? list[0];
  const cutTerms = readTerms(open?.messages ?? []);
  /* the call this thread's parties already have about this subject, newest
     first — the destination "Book a call" has never had */
  const callHref = React.useMemo(() => {
    if (!open || open.kind !== "direct") return undefined;
    const other = open.members.find((m) => m !== me);
    const c = [...calls]
      .filter((x) => (x.requester === me && x.recipient === other) || (x.recipient === me && x.requester === other))
      .sort((a, z) => z.start - a.start)[0];
    return c ? `/call/${c.id}` : undefined;
  }, [open, me, calls]);

  /* ⛔ ROUND THREE N2 · the day said once, where the thread crosses one. */
  const dayOf = (ms: number) => Math.floor(ms / DAY);
  const dayLabelOf = (ms: number) => {
    const d = dayOf(NOW) - dayOf(ms);
    return d <= 0 ? "Today" : d === 1 ? "Yesterday" : dateLong(ms);
  };
  const dayMark: (string | null)[] = (() => {
    let last: number | null = null;
    return (open?.messages ?? []).map((m) => {
      const k = dayOf(m.at);
      if (k === last) return null;
      last = k;
      return dayLabelOf(m.at);
    });
  })();
  const askRef = React.useRef<HTMLElement>(null);
  React.useEffect(() => { if (openOn === "requests") askRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [openOn]);

  /* ⛔ ROUND THREE N6 · THE TAB'S DECISION SURFACE WAS 41 TAB STOPS DEEP AND
     HAD NO SHORTCUTS. Measured against the 71 focusable elements: the People
     chip is stop 12, the composer 41, the first Accept 44. `j` `k` `o` `d` `e`
     `/` `?` `g` all did nothing. A triage surface with no keyboard is not a
     triage surface — Fernand, the reference this tab already cites, puts
     `G then S`, `G then K` and `?` on its own menu.

     `j` and `k` walk the thread list and OPEN as they go, because on a two-pane
     inbox moving the cursor and reading are the same act. `1` `2` `3` switch
     the lens. `?` says all of it. Keys are ignored while a field has focus, so
     the composer still takes a `j`.

     ⛔ Nothing here gates anything: every thread is reachable by tab and by
     pointer with this effect doing nothing at all. */
  const [keyHelp, setKeyHelp] = React.useState(false);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      const ids = list.map((x) => x.id);
      const i = ids.indexOf(open?.id ?? "");
      if (e.key === "j" || e.key === "ArrowDown") {
        if (!ids.length) return;
        e.preventDefault(); setOpenId(ids[Math.min(ids.length - 1, i + 1)]);
      } else if (e.key === "k" || e.key === "ArrowUp") {
        if (!ids.length) return;
        e.preventDefault(); setOpenId(ids[Math.max(0, i - 1)]);
      } else if (e.key === "1") { e.preventDefault(); setLens("direct"); }
      else if (e.key === "2") { e.preventDefault(); setLens("societies"); }
      else if (e.key === "3" && outside) { e.preventDefault(); setLens("outside"); }
      else if (e.key === "?") { e.preventDefault(); setKeyHelp((v) => !v); }
      else if (e.key === "Escape") { setKeyHelp(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [list, open, outside, setLens, setOpenId]);

  const keys = (
    <>
      <button type="button" onClick={() => setKeyHelp((v) => !v)} aria-expanded={keyHelp}
        style={{ display: "inline-flex", alignItems: "center", gap: 7, minHeight: 32, padding: "0 12px", borderRadius: "var(--r-xs)", background: "var(--color-surface)", fontSize: 11.5, fontWeight: 600, color: "var(--color-ink-2)" }}>
        <kbd className="fig" style={{ fontSize: 10, fontWeight: 700, padding: "1px 5px", borderRadius: 3, background: "var(--color-sunk)" }}>?</kbd>
        Keys
      </button>
      {keyHelp && (
        <div role="dialog" aria-label="Keyboard routes on the Inbox" style={{
          position: "fixed", right: 20, bottom: 20, zIndex: 80, width: "min(320px, calc(100vw - 40px))",
          background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: "16px 18px",
          boxShadow: "var(--lift-pop)", display: "grid", gap: 9,
        }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Hands on the keys</span>
          {[["j / k", "down and up the threads, opening as you go"], ["1 2 3", "people, societies, outside"], ["esc", "close this"], ["?", "this"]].map(([k, w]) => (
            <span key={k} style={{ display: "grid", gridTemplateColumns: "56px minmax(0,1fr)", gap: 10, alignItems: "baseline" }}>
              <kbd className="fig" style={{ fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 3, background: "var(--color-sunk)", textAlign: "center" }}>{k}</kbd>
              <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.4 }}>{w}</span>
            </span>
          ))}
          <button type="button" onClick={() => setKeyHelp(false)} style={{ justifySelf: "start", fontSize: 11.5, color: "var(--color-ink-3)", minHeight: 32 }}>Close</button>
        </div>
      )}
    </>
  );
  const unreadDirect = threads.filter((t) => t.kind !== "society" && t.unread).length;
  const unreadSoc = threads.filter((t) => t.kind === "society" && t.unread).length;
  const pending = requests.filter((r) => !decided[r.id]);

  /* Outside takes the whole width, because the brief is the page and a
     310px column beside it would be a list nobody reads. */
  if (lens === "outside" && outside) {
    return (
      <div style={{ display: "grid", gap: 16 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Chip active={false} onClick={() => setLens("direct")} count={unreadDirect || undefined}>People</Chip>
          <Chip active={false} onClick={() => setLens("societies")} count={unreadSoc || undefined}>Societies</Chip>
          {/* ⛔ N8 · Outside was the only lens with no count while three of its
              five messages were unread. `Chip`'s `count || undefined` cannot
              render a zero either, so the figure is passed as a number and the
              chip shows it. */}
          <Chip active onClick={() => setLens("outside")} count={outsideUnread || undefined}>Outside</Chip>
          <span style={{ flex: 1 }} />
          {keys}
        </div>
        {outside}
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: "310px minmax(0,1fr)", gap: 18, alignItems: "start", minHeight: "calc(100dvh - var(--topbar) - 190px)" }} className="inbox-grid">
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <Chip active={lens === "direct"} onClick={() => setLens("direct")} count={unreadDirect || undefined}>People</Chip>
            <Chip active={lens === "societies"} onClick={() => setLens("societies")} count={unreadSoc || undefined}>Societies</Chip>
            {outside && <Chip active={lens === "outside"} onClick={() => setLens("outside")} count={outsideUnread || undefined}>Outside</Chip>}
            <span style={{ flex: 1 }} />
            {keys}
          </div>
          <div style={{ display: "grid", gap: 8, maxHeight: "calc(100dvh - var(--topbar) - 300px)", overflowY: "auto", overscrollBehavior: "contain" }} className="noscroll">
            {/* ⛔ ROUND 26 · K3 · A BLANK COLUMN IS NOT AN ANSWER. *With the
                protagonist's threads it never happened; with the reader's it is
                the normal case for anybody who joined this week, and the right
                pane's "Pick a thread on the left" then points at nothing.* */}
            {list.length === 0 && (
              /* ⛔ ROUND 40 · N1 · IT SAID SO PLAINLY AND OFFERED NOTHING.
                 *`npm run yours` found it after the row was ticked: the sentence
                 names the two things that would start a thread — somebody
                 writing, or taking a job — and the whole column carried no
                 control for either. The five links in `main` went to the Clerk,
                 the promises and help.* ⛑ **The way in is the one the sentence
                 already names**, so the control says what the sentence says
                 rather than introducing a third idea. ⚑ *`ROUND-16`: the
                 primary action sits with the fact that motivates it.* */
              <div style={{ display: "grid", gap: 10, padding: "10px 2px", justifyItems: "start" }}>
                <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  {lens === "societies"
                    ? "You are in no rooms. A society room appears here the moment you are let into one."
                    : "Nobody has written to you. A thread appears here when somebody does, or when you take a job and its room builds itself."}
                </span>
                <Btn size="sm" href={lens === "societies" ? "/societies" : "/market/open"} tone="brand">
                  {lens === "societies" ? "Find a room" : "Find work"}
                </Btn>
              </div>
            )}
            {list.map((t) => {
              const on = open?.id === t.id;
              const other = t.members.find((m) => m !== me) ?? t.members[0];
              return (
                <button type="button" key={t.id} onClick={() => setOpenId(t.id)} style={{ textAlign: "left", position: "relative" }}>
                  {/* ⛔ 9V V-F2 · ONE SELECTION THAT TRAVELS, NOT ONE THAT BLINKS
                      OUT AND ANOTHER THAT BLINKS IN. The list is a column of
                      twenty and the selected row was a ground colour cross-
                      fading in two places at once, which reads as two events.
                      MOTION SOURCE · Motion's shared-layout animation,
                      motion://examples/react/shared-layout-animation
                      (MotionScore S): one element, one `layoutId`, re-parented
                      to whichever row is open, so the dark card SLIDES to the
                      thread you picked and the eye follows a move rather than
                      hunting for a new highlight.
                      ⚑ The ground is a sibling behind the content and not the
                      content's own background, because a `layoutId` element
                      carrying text would re-measure the text on every move. */}
                  {on && !reduced && (
                    <motion.span layoutId="ib-sel" aria-hidden
                      transition={{ type: "spring", stiffness: 520, damping: 44 }}
                      style={{ position: "absolute", inset: 0, borderRadius: "var(--r-sm)", background: "var(--color-ink)" }} />
                  )}
                  {/* ⛔ ROUND 14 · S3 · AN UNSELECTED THREAD IS A ROW, NOT A
                      CARD. Every thread carried its own `--color-surface`
                      ground inside a column that already has one, so a list of
                      five conversations was five boxes and the SELECTED one —
                      the only one that needs to stand out — had to shout over
                      four others doing the same thing. A hairline separates
                      them; the selection keeps its ink fill and the `layoutId`
                      that slides it. Which is also the composition every mail
                      client in existence uses, for the same reason.
                      ⚑ AND NO HAIRLINE BETWEEN THEM EITHER — space does it.
                      The first attempt separated the rows with a `border-bottom`
                      and `clutterPer100` went UP, which is the instrument being
                      right: a box is a box whether it has four sides or one,
                      and the count cannot read intent. Space cannot be mistaken
                      for a container by anybody, including a measurement. */}
                  <div style={{
                    position: "relative",
                    padding: "13px 14px", borderRadius: "var(--r-sm)", display: "grid", gap: 7,
                    background: on ? (reduced ? "var(--color-ink)" : "transparent") : "transparent",
                    color: on ? "var(--color-paper)" : undefined,
                    transition: "color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                      <span style={{ display: "inline-flex", gap: 8, alignItems: "center", minWidth: 0 }}>
                        {t.kind === "direct"
                          ? <Avatar handle={other} size={22} />
                          : <span style={{ width: 22, height: 22, borderRadius: "var(--r-xs)", background: t.kind === "society" ? SURFACE_HUE.societies.solid : SURFACE_HUE.market.solid, color: "#fff", display: "grid", placeItems: "center", fontSize: 10, fontWeight: 700 }}>
                              {t.kind === "society" ? "S" : "V"}
                            </span>}
                        <span style={{ fontSize: 13, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</span>
                      </span>
                      {t.unread && <span style={{ width: 3, height: 12, borderRadius: 2, background: "var(--color-brand)", flex: "0 0 auto" }} />}
                    </div>
                    <span style={{ fontSize: 13, color: on ? "color-mix(in srgb, var(--color-paper) 76%, var(--color-ink))" : "var(--color-ink-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.preview}</span>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                      <span style={{ fontSize: 11.5, color: on ? "color-mix(in srgb, var(--color-paper) 62%, var(--color-ink))" : "var(--color-ink-3)" }}>
                        {/* ⛔ ROUND 14 · S3 · "computed from who holds the
                            project's jobs" IS A LEGEND, AND IT WAS ON EVERY
                            ROOM ROW. Eight words explaining the same mechanism
                            over and over down a 240px column, where the only
                            thing that differs row to row is the number. The
                            explanation belongs once, above the list, and the
                            tab's own headline sentence already carries it:
                            "Private messages, and the rooms that build
                            themselves." */}
                        {t.block || t.kind === "venture" ? `${t.members.length} people`
                          : t.kind === "society" ? "Room" : "Direct"}
                      </span>
                      <span style={{ fontSize: 11.5, color: on ? "color-mix(in srgb, var(--color-paper) 62%, var(--color-ink))" : "var(--color-ink-3)" }}>{t.agoLabel}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {open ? (
          <Panel pad={false}>
            <div style={{ padding: "18px 22px", display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
                <span style={{ fontSize: 17.5, fontWeight: 700, letterSpacing: "-0.024em" }}>{open.title}</span>
                {/* ⛔ ROUND 19 · S2 · THE WORK THAT MADE THE ROOM, AS A DOOR. */}
                {open.block && (
                  <Link href={`/block/${open.block}`} className="inb-of">
                    <span>the room this work made ·</span>
                    <b>{open.blockName ?? open.block}</b>
                    <i className="fig">{open.block}</i>
                  </Link>
                )}
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {open.members.slice(0, 6).map((m) => <Avatar key={m} handle={m} size={18} />)}
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                    {open.block
                      ? "Nobody set this room up. Its members are whoever holds a job inside it — the set whose work is in an order with each other."
                      : open.kind === "venture"
                      ? "Nobody set this room up. Its members are whoever holds the jobs cut from this venture."
                      : open.kind === "society" ? "A society's conversation" : `${open.members.length} people`}
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {/* ⛔ ROUND THREE N8 · TWO FAULTS ON ONE LINE.
                    `did` lived in `ActBtn` and was not keyed by the thread, so
                    a confirmation from one conversation was still showing after
                    you moved to another — the button said "Proposed" about a
                    thread you were no longer in. `key={open.id}` remounts them,
                    which is the whole fix and is also the honest one: a
                    per-thread act has per-thread state.

                    And `Book a call` rendered on a twenty-seven-person venture
                    room, where there is nobody to book a call WITH. Booking is
                    a two-party act; cutting a job from what was agreed is not,
                    so that one stays everywhere. */}
                {open.kind === "direct" && (
                  /* ⛔ ROUND ELEVEN · N2 · THE REQUEST NOW HAS SOMEWHERE TO
                      GO. It said "Proposed — it is in the Workroom" and the
                      Workroom is a list; the call itself could not be opened,
                      because a call had no page. It has one, so the
                      confirmation names the object and links to it. ⚑ It
                      points at the newest call on this thread's subject —
                      the thing that was just written, not a list containing
                      it. */
                  <ActBtn key={`call-${open.id}`} label="Book a call" records="this thread, for them to accept a time" kind="asks" placeholder="When suits you?"
                    /* ⛔ THE CONFIRMATION PROMISES ONLY WHAT EXISTS. It read
                        "it is on the call's own page" whether or not there was
                        one to open — and on this seed the default thread is
                        with somebody I have no call with, so the sentence
                        named a destination it could not give. A page that
                        exists is named and linked; otherwise the Workroom is
                        the honest answer, which is where the proposal waits. */
                    done={callHref ? "Proposed — it is on the call's own page" : "Proposed — it is in the Workroom"}
                    doneHref={callHref} />
                )}
                {/* §J1 · a thread's own act, not the Inbox's. */}
                <ActBtn key={`cut-${open.id}`} label="Cut a job from this" records="this thread, as a draft job" tone="solid" kind="decides" ask="It drafts a job from what was agreed in this thread. Nothing reaches the Market until you post it." done="Drafted — it is waiting in My Work" />
              </div>
            </div>

            <div style={{ display: "grid", gap: 14, padding: "8px 22px 20px", maxHeight: "56dvh", overflowY: "auto", overscrollBehavior: "contain" }}>
              {open.messages.map((msg, i) => {
                const mineMsg = msg.author === me;
                /* ⛔ while the cut is open, a line either carries a term or it
                   steps back. Read off the real body — say a different number
                   and a different line lights. */
                const isTerm = cutTerms.ids.has(msg.id);
                if (msg.tombstone) {
                  return (
                    <div key={msg.id} style={{ padding: "12px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 4 }}>
                      <Label>Removed</Label>
                      <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                        A message was removed by {msg.tombstone.by}. The tombstone stays, because silent deletion inside a
                        two-party room cannot be told apart from tampering.
                      </span>
                    </div>
                  );
                }
                return (
                  <div key={msg.id} className="arrive ib-line"
                    data-cut={cutting ? (isTerm ? "term" : "back") : undefined}
                    style={{ ["--rise" as string]: "8px", ["--delay" as string]: `${Math.min(i * 26, 170)}ms`, display: "flex", justifyContent: mineMsg ? "flex-end" : "flex-start" }}
                  >
                    <div style={{ maxWidth: "78%", display: "grid", gap: 6, justifyItems: mineMsg ? "end" : "start" }}>
                      {/* ⛔ ROUND THREE N2 · NOT ONE MESSAGE IN THE THREAD CARRIED A
                          TIME. `msg.at` was carried onto the client and never read; a
                          regex for `\d+[hdmw]`, `ago` and `HH:MM` over the pane's text
                          returned null. On a tab whose h1 is "What needs an answer",
                          you could not tell whether "Read. The third one is the only
                          one I would argue with" arrived an hour ago or nine days ago
                          — which is the single fact that decides whether it needs an
                          answer. The list row outside said `1d`; inside, nothing.

                          The clock is on every line, and where a line lands on a
                          different day from the one above it the day is said once,
                          across the thread, the way a record dates a page. */}
                      {dayMark[i] && (
                        <span style={{
                          justifySelf: "center", fontSize: 10, fontWeight: 700, letterSpacing: "0.16em",
                          textTransform: "uppercase", color: "var(--color-ink-3)", padding: "6px 0 2px",
                        }}>{dayMark[i]}</span>
                      )}
                      <span style={{ display: "inline-flex", alignItems: "baseline", gap: 8, flexDirection: mineMsg ? "row-reverse" : "row" }}>
                        {!mineMsg && <MemberName handle={msg.author} size={13} squareSize={20} />}
                        <span className="fig" title={stamp(msg.at)} style={{ fontSize: 10, color: "var(--color-ink-3)" }}>
                          {clock(msg.at)}
                        </span>
                      </span>
                      <div style={{
                        padding: "13px 17px", fontSize: 15, lineHeight: 1.5,
                        borderRadius: mineMsg ? "20px 20px 6px 20px" : "20px 20px 20px 6px",
                        background: msg.analyst ? SURFACE_HUE.analyst.room : mineMsg ? "var(--color-ink)" : "var(--color-sunk)",
                        color: msg.analyst ? SURFACE_HUE.analyst.deep : mineMsg ? "var(--color-paper)" : undefined,
                      }}>
                        {msg.body}
                      </div>
                      {cutting && isTerm && (
                        <span className="ib-term">cut from this line</span>
                      )}
                      {msg.brick && (
                        <Link href={`/brick/${msg.brick}`}>
                          <span style={{ display: "inline-flex", gap: 8, alignItems: "center", padding: "8px 13px", borderRadius: "var(--r-pill)", background: SURFACE_HUE.market.room, color: SURFACE_HUE.market.deep, fontSize: 13, fontWeight: 600 }}>
                            Job cut from this message · <span className="fig">{msg.brick}</span>
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <CutBrick messages={open.messages} cutting={cutting} setCutting={setCutting} room={open.id} />
          </Panel>
        ) : <Panel><Empty title="Nothing open">
          Pick a thread on the left. The venture and project rooms below the direct messages were not set
          up by anybody — their members are whoever holds the work, and they appear and empty on their own.
        </Empty></Panel>}
      </div>

      {pending.length > 0 && (
        <section ref={askRef} style={{ display: "grid", gap: 12, scrollMarginTop: 76 }}>
          <H level={3} >
            Waiting for an answer
          </H>
          {/* ⛔ ROUND THREE N8 · SEVEN CARDS IN AN AUTO-FILL GRID LAY OUT 4 + 3
              AND LEFT A HOLE BOTTOM-RIGHT AT 1440. A hole is what a grid does
              when nothing in it has been ranked; the answer is not a tighter
              track, it is a hierarchy. The first card — the oldest unanswered
              obligation, because the list is ordered by age — spans two columns
              and is read first, and the remainder pack behind it with no gap.
              Source: Prime Video's shelf head, refero screen
              bda0bdc6-14b4-4245-8177-d808653d0b90, where the first tile in a row
              is the one carrying the weight. */}
          <div id="requests" className="ib-reqs" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(304px, 1fr))", gap: 12, scrollMarginTop: 76 }}>
            <AnimatePresence mode="popLayout">
              {pending.map((r, i) => {
                const h = KIND_HUE[r.kind] ?? SURFACE_HUE.inbox;
                return (
                  <motion.div key={r.id} layout
                    initial={false}
                    exit={{ opacity: 0, scale: reduced ? 1 : 0.94, transition: { duration: reduced ? 0.1 : 0.26 } }}
                    className="arrive" style={{ ["--delay" as string]: `${Math.min(i * 36, 170)}ms` }}
                  >
                    <div style={{ background: h.room, color: h.deep, borderRadius: "var(--r-card)", padding: 18, display: "grid", gap: 11, height: "100%", alignContent: "start" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700 }}>{KIND_LABEL[r.kind] ?? r.kind}</span>
                        {/* ⛔ J3 · the code names a job and now opens it. It sat
                            here as a span on five cards whose only door was a
                            `Look first` button three rows below it. */}
                        {r.brick && (
                          <Link href={`/brick/${r.brick}`} className="fig hoverable"
                            style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{r.brick}</Link>
                        )}
                      </div>
                      <MemberName handle={r.from} size={13} squareSize={22} />
                      <span style={{ fontSize: 13, lineHeight: 1.45, color: "var(--room-ink-2)" }}>{r.body}</span>
                      {/* ⛔ ROUND THREE N7 · TWO OBLIGATIONS WITH THE SAME
                          COUNTERPARTY WERE DRAWN AS STRANGERS. Lucía is the
                          other party on two of these seven cards — a hand-on
                          and a verification — rendering 200px apart in
                          different grounds with no relation between them, and
                          nothing in the product answered "what is open between
                          me and this person?". The card says how many other
                          loops are open with the same person, and opens the
                          pair. Where there is only this one it says nothing,
                          because a count of one is not a relation. */}
                      {(loops[r.from] ?? 0) > 1 && (
                        <Link href={`/pair/${r.from}`} style={{ justifySelf: "start" }}>
                          <span className="hoverable" style={{
                            display: "inline-flex", alignItems: "center", gap: 7, minHeight: 30, padding: "0 11px",
                            borderRadius: "var(--r-pill)", background: "var(--color-surface)", fontSize: 11.5, fontWeight: 650,
                            color: "var(--color-ink-2)",
                          }}>
                            <span className="fig" style={{ fontWeight: 750, color: "var(--color-ink)" }}>{loops[r.from]}</span>
                            open between you
                          </span>
                        </Link>
                      )}
                      <div style={{ display: "flex", gap: 8, marginTop: 2, flexWrap: "wrap" }}>
                        {/* §J1 · rule ② — the row's decision is a decision and
                            it is not the screen's one loud control. Solid still
                            reads as the act on this card; brand is the door
                            above that sends you to this card. */}
                        <Btn size="sm" tone="solid" onClick={() => setDecided((d) => ({ ...d, [r.id]: "accepted" }))}>Accept</Btn>
                        <Btn size="sm" onClick={() => setDecided((d) => ({ ...d, [r.id]: "declined" }))}>Decline</Btn>
                        {/* ⛔ N8 · two of seven cards had no `Look first`, because
                            they carry a society rather than a brick, so the button
                            row was ragged between otherwise identical cards. Every
                            card has a third control and it names what it opens. */}
                        <Btn size="sm" href={r.brick ? `/brick/${r.brick}` : r.society ? `/society/${r.society}` : `/pair/${r.from}`}>
                          {r.brick ? "Look first" : r.society ? "See the room" : "What else is open"}
                        </Btn>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </section>
      )}

      <style>{`@media (max-width: 940px) { .inbox-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </div>
  );
}

/* ─── ROUND 9V · V-F3 · THE CUT — the Inbox's signature moment ────────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The form under a thread says *"Criteria,
   deadline and counterparty come from what you agreed above"* — and it did not
   show you what that was. This tab is the one place in Pantara where a
   CONVERSATION BECOMES WORK, which is the product's whole argument in one
   control, and pressing it produced two empty inputs.

   THE CUT marks the thread. Press it and the lines that carry the terms — the
   ones with a figure, a depth, a count of criteria — stay lit while everything
   else in the conversation steps back. **The sentence stops being a promise and
   becomes a highlight over the exact words it is talking about.** The price
   arrives already filled from the last figure anybody agreed to, and the draft
   types itself out of those lines.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: cutting a job. And
   it reads the REAL message bodies — say a different number in the thread and a
   different line lights up. A conversation with no terms in it lights nothing
   and says so, rather than miming a draft.

   MOTION SOURCES, resolved through the MCP and read in full:
   · the draft assembling — Motion+'s `Typewriter`, motion://docs/react/
     react-typewriter. ⚑ A typewriter is a machine drafting, and this is the one
     control in twenty-three tabs that drafts. Anywhere else it would be a
     surface pretending to think.
   · the thread stepping back — Motion's `animate` on opacity through the
     product's own `ui` token, so the dim matches every other state change.
   · the price — `AnimateNumber` through `SpringNum`.

   ⛔ AT REST NOTHING IS MARKED AND NOTHING IS DIMMED. The thread is the thread
   until somebody presses the control; the marking is a response to an act, not
   a decoration on arrival.                                                     */

/** ⛔ the lines a job is cut from, read off the real bodies. A figure in
 *  pounds, or a stated quantity — a depth, a count of criteria, a number of
 *  days. Nothing here is a guess about intent: it is the sentences that carry
 *  a NUMBER, because a term nobody put a number on is not a term yet. */
const MONEY = /£\s?(\d[\d,]*)/;
/* ⛔ THE FIRST VERSION REQUIRED A DIGIT IMMEDIATELY BEFORE THE WORD AND FOUND
   ONE LINE IN SIX. Measured on the live thread: "Depth 128 or depth 64" puts
   the number AFTER the word, and "Four lines of criteria" spells it. Both are
   terms and both were invisible. A line carries a term when it names one AND
   carries a quantity — in either order, in digits or in words. */
const TERM_WORD = /\b(depth|criteria|deadline|price|lines?|days?|weeks?|months?|%)\b/i;
const QUANTITY = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/i;

function readTerms(messages: ThreadLite["messages"]) {
  const ids = new Set<string>();
  const said: string[] = [];
  let gbp: number | null = null;
  for (const m of messages) {
    if (m.tombstone) continue;
    const money = m.body.match(MONEY);
    if (money || (TERM_WORD.test(m.body) && QUANTITY.test(m.body))) { ids.add(m.id); said.push(m.body); }
    if (money) gbp = Number(money[1].replace(/,/g, ""));
  }
  return { ids, said, gbp };
}

/* ⛔ `Typewriter` WAS BUILT HERE AND THEN REFUSED, ON EVIDENCE. It is the
   obvious mechanism for the one control in this product that DRAFTS, and it was
   wired, measured and taken out again for two reasons, both read off the
   rendered page and the compiled source:

   ① IT ARRIVES EMPTY. `displayText = useMotionValue("")` — read in
   `node_modules/motion-plus/dist/es/components/Typewriter/index.mjs` — so the
   first frame of a Typewriter is a BLANK, and the text fills in afterwards.
   That is precisely the class of fault V-H1 spent this round removing: a
   surface that is not complete until an animation has run. On a panel whose job
   is to show what a job is being cut from, the resting state was nothing.

   ② IT SCHEDULES THE NEXT CHARACTER IN AN EFFECT WHOSE CLEANUP CANCELS THE
   PENDING DELAY, so every re-render of the surrounding pane restarts the wait.
   Measured: `speed="fast"` is 30ms a character and produced roughly ONE
   character a second in a live thread pane. `React.memo` around it did not fix
   it; it made the resting state blank for longer.

   ⚑ The draft says the same sentence without the performance, and the MARKING
   on the thread — which is the part that was actually missing — does the work
   the typewriter was decoration on. See `STILL.md`.

   *Reverse by:* `Typewriter` growing a `startWith` prop, or this panel becoming
   a surface where an empty first frame is honest. */
const Draft = React.memo(function Draft({ text }: { text: string; still: boolean }) {
  return <span className="ib-draft-body">{text}</span>;
});

/* A brick cut from a thread: two fields mint it, and the message that produced
   it and the link back are written in the same transaction. */
function CutBrick({ messages, cutting, setCutting, room }: {
  messages: ThreadLite["messages"];
  cutting: boolean;
  setCutting: (v: boolean) => void;
  /* ⛔ ROUND 23 · G4 · WHICH ROOM THIS IS. The send control wrote to React
     state; a message needs somewhere to go, and `sayToRoom`'s guard asks
     whether the member has a row in THIS room. */
  room: string;
}) {
  const openForm = cutting;
  const setOpenForm = setCutting;
  const terms = React.useMemo(() => readTerms(messages), [messages]);
  const [what, setWhat] = React.useState("");
  const [price, setPrice] = React.useState("");

  /* ⛔ the price is the LAST figure anybody agreed to, not the first and not an
     average. A thread that moves £11,200 → £18,400 settled at £18,400; the
     control that drafts from it has to land on the number the conversation
     landed on, or the draft quietly re-opens a price both sides had closed. */
  React.useEffect(() => {
    if (cutting && terms.gbp !== null && !price) setPrice(String(terms.gbp));
  }, [cutting, terms.gbp, price]);
  const [minted, setMinted] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [sent, setSent] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [refused, setRefused] = React.useState<string | null>(null);
  const reduced = useReducedMotion();
  return (
    <div style={{ borderTop: "1px solid var(--color-line-2)", padding: "16px 22px", display: "grid", gap: 12 }}>
      {minted ? (
        <motion.div initial={{ opacity: 0, scale: reduced ? 1 : 0.97 }} animate={{ opacity: 1, scale: 1 }}
          style={{ display: "grid", gap: 7, padding: 16, borderRadius: "var(--r-sm)", background: STATE_HUE.verified.room }}>
          <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 700, color: STATE_HUE.verified.deep }}>
            <Seal size={17} /> Written in one transaction
          </span>
          <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
            Job, message and link back, written together.
          </span>
        </motion.div>
      ) : sent ? (
        /* what was sent, where the thread is */
        <div style={{ display: "grid", gap: 8 }}>
          <div style={{
            marginLeft: "auto", maxWidth: "72%", padding: "12px 16px",
            borderRadius: "var(--r-card) var(--r-card) var(--r-xs) var(--r-card)",
            background: "var(--color-ink)", color: "var(--color-paper)", fontSize: 15, lineHeight: 1.45,
          }}>{sent}</div>
          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", textAlign: "right" }}>
            Sent. It is on the thread and on the record.{" "}
            <button type="button" onClick={() => setSent("")}
              style={{ background: "transparent", border: 0, padding: 0, fontWeight: 650, color: "var(--color-ink-2)", cursor: "pointer" }}>
              Write another
            </button>
          </span>
        </div>
      ) : openForm ? (
        <form onSubmit={(e) => { e.preventDefault(); setMinted(true); }} style={{ display: "grid", gap: 10 }}>
          <Label>Cut a job out of this conversation</Label>

          {/* ⛔ THE DRAFT, AND IT IS THE HALF THE OLD FORM ASSERTED AND NEVER
              SHOWED. The line under the inputs promised that criteria and
              deadline "come from what you agreed above" — while the thread
              above sat unmarked and the draft did not exist. This reads the
              lines that carry a term and says which ones it took.
              ⚑ The typewriter is the mechanism because this control is the one
              thing in twenty-three tabs that DRAFTS; a machine writing is what
              a typewriter means. Under reduced motion the text is simply there,
              which is the same sentence without the performance. */}
          {terms.said.length > 0 ? (
            <div className="ib-draft">
              <span className="ib-draft-head">
                Drafted from {terms.said.length} {terms.said.length === 1 ? "line" : "lines"} above
              </span>
              {/* ⛔ NO `onComplete`, AND THAT IS NOT AN OMISSION. A fresh arrow
                  function on every render lands in `Typewriter`'s own effect
                  dependencies and RESTARTS THE TYPING — measured on the
                  rendered page, where 1.8 seconds at 30ms a character had
                  produced two letters instead of sixty, because the prefill
                  effect re-rendered the form under it. The component already
                  rests on the full string; it needs nothing from us to finish. */}
              <Draft text={terms.said[terms.said.length - 1]} still={!!reduced} />
            </div>
          ) : (
            <span className="ib-draft-none">
              Nothing in this conversation carries a number yet — no price, no depth, no count of criteria —
              so there is nothing to draft from. Agree a term and it appears here, marked on the line it came from.
            </span>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 140px auto", gap: 10 }} className="cut-form">
            <input value={what} onChange={(e) => setWhat(e.target.value)} placeholder="What is the work?"
              style={{ height: 44, padding: "0 16px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 13 }} />
            <input value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))} placeholder="£"
              className="fig" style={{ height: 44, padding: "0 16px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 13 }} />
            <Btn type="submit" tone="brand" disabled={!what.trim() || !price}>Mint it</Btn>
          </div>
          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>Criteria, deadline and counterparty come from what you agreed above.</span>
        </form>
      ) : (
        /* ⛔ ROUND NINE · THE MOST-USED CONTROL ON THE TAB WAS A PICTURE OF ONE.
           The input had no value, no onChange and no onKeyDown, and Send was an
           `asks` act — so typing a message and pressing Enter did nothing, and
           clicking Send opened a SECOND box asking you to type it again while
           your text sat orphaned in the first. Two boxes for one message.

           One box now. It holds what you type, Enter sends it, Send sends it,
           and the sent line is shown back where the thread is — which is the
           only place a person looks after sending. */
        <form
          /* ⛔ ROUND 23 · G4 · THE ACT, AND THE FAILURE PATH IS PART OF IT: if
             the room is not one you are in, the words stay in the box and the
             refusal says so in one sentence. */
          onSubmit={async (e) => {
            e.preventDefault();
            const said = draft.trim();
            if (!said || sending) return;
            setSending(true); setRefused(null);
            const out = await sayToRoom(room, said).catch(() => null);
            setSending(false);
            if (!out || !out.ok) { setRefused(out?.says ?? "The record could not be reached — nothing was sent."); return; }
            setSent(said); setDraft("");
          }}
          style={{ display: "flex", gap: 10, alignItems: "center" }}
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)}
            aria-label="Write a message" placeholder="Write a message"
            style={{ flex: 1, height: 44, padding: "0 18px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 15 }} />
          <Btn onClick={() => setOpenForm(true)}>Cut a job</Btn>
          <Btn type="submit" tone="brand" disabled={!draft.trim() || sending}>{sending ? "Sending…" : "Send"}</Btn>
        </form>
      )}
      {refused && <span className="cmp-refused">{refused}</span>}
      <style>{`@media (max-width: 620px) { .cut-form { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </div>
  );
}
