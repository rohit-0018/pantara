"use client";
import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label } from "./prim";
import { type Busy, clashes, readICS, writeICS } from "@/lib/ical";

/* ─── ROUND 15 · §M8 · CALENDARS ELSEWHERE ──────────────────────────────────

   `lib/ical.ts` carries why this is a file rather than three OAuth buttons.
   This is the panel, and it replaces three chips and the objective's own
   sentence rendered as body text.

   ⛔ THE IMPORT REPORTS WHAT IT READ, INCLUDING WHEN IT FOUND NOTHING. A
   calendar import that says "connected" and nothing else is the black box this
   round has spent six commits refusing: it states the count, the window those
   events cover, how many recurring events it could only read once, and then —
   the only part that matters — which of your proposed calls it collides with.
   Zero collisions is an answer and is said as one.

   MOTION SOURCE · Motion's exit-animation pattern, motion://examples/react/
   exit-animation (MotionScore S) — the same disclosure this round uses
   elsewhere, so the reading arrives in place under the control that produced
   it. AT REST the panel is the control and its explanation, complete in the
   served markup; nothing is hidden waiting for a press.

   ⛔ AND THE FILE NEVER LEAVES THE BROWSER, WHICH IS SAID ON THE PANEL. A
   member's whole diary is the most private thing they could hand a product.
   `FileReader` reads it, `readICS` parses it, and nothing is uploaded anywhere
   — there is nowhere to upload it to, and saying so is worth more than a
   padlock. */

export interface Slot { id: string; start: number; end: number; who: string; state: string }

export function Calendars({ slots, now }: { slots: Slot[]; now: number }) {
  const reduced = useReducedMotion();
  const [busy, setBusy] = React.useState<Busy[] | null>(null);
  const [failed, setFailed] = React.useState("");
  const [wrote, setWrote] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null);

  const take = (file: File) => {
    const r = new FileReader();
    r.onload = () => {
      const rows = readICS(String(r.result ?? ""));
      if (!rows.length) {
        setBusy(null);
        setFailed(`${file.name} holds no events this can read. Export the calendar itself rather than a single invitation, and keep the .ics extension.`);
        return;
      }
      setFailed(""); setBusy(rows);
    };
    r.onerror = () => setFailed(`${file.name} could not be read.`);
    r.readAsText(file);
  };

  /* ⛔ COMPUTED OVER THE SLOTS THE PAGE ALREADY HOLDS, so a clash is against a
     real proposed call rather than against a demonstration. */
  const hits = busy
    ? slots.map((s) => ({ slot: s, against: clashes(busy, s.start, s.end) })).filter((x) => x.against.length)
    : [];
  const span = busy?.length
    ? `${fmt(Math.min(...busy.map((b) => b.start)))} to ${fmt(Math.max(...busy.map((b) => b.end)))}`
    : "";
  const recurring = busy?.filter((b) => b.recurs).length ?? 0;

  const writeBack = (s: Slot) => {
    const ics = writeICS({
      uid: s.id, start: s.start, end: s.end,
      summary: `Pantara call with ${s.who}`,
      description: `A call arranged on Pantara. The room opens at the start time.`,
      /* ⛔ ROUND 19 · S5 · THIS ADDRESS LEFT THE MACHINE, and it is the same
         defect as a gate with a typed port, one layer deeper: **the
         development address was written into the `.ics` file a member
         downloads into their real calendar.** On a deployed site it is dead
         for every visitor, and it travels into their own calendar to be dead
         there too — a link they will click weeks later, pointing at a server
         that was never theirs.
         ⚑ THIS IS A CLIENT COMPONENT, so it can read the origin it is actually
         being served from. Nothing derives it; the browser already knows. */
      url: `${window.location.origin}/call/${s.id}`,
    }, now);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `pantara-${s.id}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    setWrote(s.id);
  };

  const accepted = slots.filter((s) => s.state === "accepted");

  return (
    <div className="cal">
      <Label>Calendars elsewhere</Label>
      <span className="cal-says">
        Google, Outlook and Apple all export <span className="fig">.ics</span>, and all three read it back.
        Drop yours in and every call proposed here is checked against it. The file stays in this browser;
        there is nowhere here to send it.
      </span>

      <input ref={input} type="file" accept=".ics,text/calendar" className="cal-file"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) take(f); }} />
      <button type="button" className="cal-go" onClick={() => input.current?.click()}>
        {busy ? "Read another" : "Read a calendar"}
      </button>

      {failed && <span className="cal-no">{failed}</span>}

      <AnimatePresence initial={false}>
        {busy && (
          <motion.div
            initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.26, 0.02, 0.23, 0.94] }}
            style={{ overflow: "hidden" }}
          >
            <div className="cal-read">
              <b>{busy.length} busy {busy.length === 1 ? "block" : "blocks"}</b>
              <span>{span}.{recurring > 0 && ` ${recurring} of them ${recurring === 1 ? "repeats" : "repeat"}, and this reads the first of each — so your week may be busier than the count.`}</span>

              {hits.length === 0 ? (
                <span className="cal-clear">
                  Nothing here touches your {slots.length} proposed {slots.length === 1 ? "call" : "calls"}.
                </span>
              ) : (
                <div className="cal-hits">
                  {hits.map(({ slot, against }) => (
                    <span key={slot.id} className="cal-hit">
                      <b>{fmt(slot.start)} with {slot.who}</b>
                      <i>runs into {against.map((a) => `“${a.summary}”`).join(", ")}</i>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {accepted.length > 0 && (
        <div className="cal-back">
          <Label>Write one back</Label>
          {accepted.map((s) => (
            <span key={s.id} className="cal-row">
              <span>{fmt(s.start)} with {s.who}</span>
              <button type="button" className="cal-out" onClick={() => writeBack(s)}>
                {wrote === s.id ? "Written" : "Add to your calendar"}
              </button>
            </span>
          ))}
          {wrote && (
            <span className="cal-done">
              <span className="fig">pantara-{wrote}.ics</span> is on your machine. Opening it puts the call in
              whichever calendar your machine opens it with.
            </span>
          )}
        </div>
      )}
    </div>
  );
}

const fmt = (t: number) =>
  new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
