"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label, Btn, Chip, Money, MemberName, Seal, DomainMark } from "./prim";
import { Avatar } from "./Picture";
import { SpringNum } from "./draw";
import { CallScribe } from "./CallScribe";
import { SURFACE_HUE, STATE_HUE } from "@/lib/palette";

/* MOTION SOURCE · the live indicator.
   A keyframe ARRAY on `opacity` with `repeat: Infinity` — Motion's own
   keyframes syntax, the mechanism behind the pulsing states in
   motion://examples/react/exit-animation and documented under animation
   keyframes. It runs only while the call is live, and `useReducedMotion`
   replaces it with the resting opacity rather than a slower loop.
   ⛔ Nothing here gates content: the room is complete with the pulse stopped. */

/* The call, in the terminal. Streams pass directly between browsers, so each
   participant encodes one for every other — four is the ceiling and a fifth is
   refused at the participant row, not in the interface. */

/* ⛔ ROUND THREE · `--color-oink-3` ON THE ROOM'S OWN GROUND IS 4.14:1 at 11.5px
   and 3.72 on the lighter plate — under the floor on every explanatory line in
   this room, including the three that state what the product refuses to do
   ("Four is the ceiling", "Attendance and punctuality write nothing"). The
   dark-ground ink family has a second step and these are what it is for. */
export function CallRoom({
  participants, subject, subjectKind, brickTitle, brickCode, brickPrice,
}: {
  participants: { handle: string; name: string }[];
  subject: string; subjectKind: string; brickTitle?: string; brickCode?: string; brickPrice?: number;
}) {
  const [muted, setMuted] = React.useState<Record<string, boolean>>({});
  const [camOff, setCamOff] = React.useState<Record<string, boolean>>({ [participants[1]?.handle ?? ""]: true });
  const [sharing, setSharing] = React.useState(false);
  const [live, setLive] = React.useState(false);
  const [price, setPrice] = React.useState(brickPrice ?? 0);
  const [wrote, setWrote] = React.useState<string[]>([]);
  /* §Q2 · the room owns whether notes are being taken, because the room is
     what has to say so persistently. */
  const [notesOn, setNotesOn] = React.useState(false);
  const reduced = useReducedMotion();
  const me = participants[0]?.handle;

  return (
    <div style={{ borderRadius: "var(--r-room)", background: "var(--color-brand-deep)", color: "var(--color-oink)", overflow: "hidden" }}>
      <div style={{ padding: "20px 24px", display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "grid", gap: 4 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 9, fontSize: 13, fontWeight: 650 }}>
            <motion.span
              animate={reduced ? {} : { opacity: live ? [1, 0.35, 1] : 1 }}
              transition={{ duration: 1.6, repeat: live ? Infinity : 0 }}
              style={{ width: 3, height: 13, borderRadius: 2, background: live ? "var(--color-brand)" : "var(--color-oink-2)" }} />
            {live ? "Live" : "Not joined"}
          </span>
          <span style={{ fontSize: 17.5, fontWeight: 700, letterSpacing: "-0.024em" }}>
            {brickTitle ?? subject}
          </span>
          <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>
            This call is attached to the {subjectKind} it is about, so what is decided lands on the record.
          </span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {/* ⛔ ROUND 17 · §Q3 · LEAVING IS A REAL CONTROL AND ITS CONSEQUENCE IS
              THE LABEL. `ROUND-15`'s rule, and it matters most here: the whole
              of §① is that nobody is asked and anybody can leave, so "you can
              leave" has to be something a person can act on without wondering
              what happens to what was already written. It says what it does
              before the press. */}
          <Btn size="sm" tone={live ? "ghost" : "brand"} onClick={() => setLive((l) => !l)}>
            {live ? (notesOn ? "Leave — notes already taken stay" : "Leave") : "Join"}
          </Btn>
        </div>
      </div>

      {/* ⛔ §Q2 · THE NOTICE, PERSISTENT, ACROSS THE TOP OF THE ROOM.
          Not a dialog, not a checkbox, not a thing to agree to — his ruling is
          that no permission is requested and the other side is TOLD. So it is a
          band that is simply there for as long as notes are being taken, in the
          state hue that means somebody should know something, and it names the
          two things a person needs: that it is on, and that leaving is theirs.
          ⚑ It renders nothing when nothing is being written, which is the
          difference between a notice and a disclaimer. */}
      {notesOn && (
        <div className="cr-told" role="status">
          <span className="cr-told-dot" aria-hidden />
          {/* ⛔ §Q4 · AND THE BAND NAMES THE TWO CLERKS APART, because driving
              found the distinction living only inside the Scribe's drawer —
              shut by default. "A member who thinks the note-taker is the
              contract will believe a call has committed them to something,
              which is the worst confusion this product could hand somebody",
              and that sentence was one click away from invisible. It is in the
              band now, which is the thing that cannot be shut. */}
          <span>
            <b>Notes are being taken on this call.</b> Nobody was asked — everybody here is told, for
            as long as it runs. Leaving is yours, and what is already written stays.
            Notes are not a contract: nothing said here binds anybody until it is signed at{" "}
            <Link href="/clerk" className="cr-told-link">the Clerk</Link>.
          </span>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(participants.length, 2)}, minmax(0,1fr))`, gap: 10, padding: "0 24px" }}>
        {participants.slice(0, 4).map((p) => {
          const off = camOff[p.handle];
          return (
            <div key={p.handle} style={{
              aspectRatio: "16/10", borderRadius: "var(--r-card)", background: "var(--color-brand-deep2)",
              display: "grid", placeItems: "center", position: "relative", overflow: "hidden",
            }}>
              {off ? (
                <div style={{ display: "grid", gap: 10, justifyItems: "center" }}>
                  <Avatar handle={p.handle} size={54} />
                  <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>camera off — audio still going</span>
                </div>
              ) : (
                /* ⛔ ROUND THREE N8 · AT REST THIS TILE SHOWED A VALUE THAT IS
                   NOT TRUE. `animate` on a keyframe array starts the loop at
                   mount, so an untouched page measured opacity 0.663 mid-cycle
                   while the value the state says is 0.4. Standing rule 1: no
                   element renders an animation start value, and a breathing
                   element renders one for most of every cycle. `initial` pins
                   the resting value, so the served frame and the first painted
                   frame are both the truth and the breath is a departure from
                   it rather than a replacement for it. */
                <motion.div
                  initial={{ opacity: live ? 0.55 : 0.4 }}
                  animate={reduced ? { opacity: live ? 0.55 : 0.4 } : { opacity: live ? [0.55, 0.8, 0.55] : 0.4 }}
                  transition={{ duration: 3.4, repeat: Infinity }}
                  style={{ position: "absolute", inset: 0, background: `linear-gradient(140deg, hsl(${(p.handle.charCodeAt(0) * 7) % 360} 45% 34%), var(--color-brand-deep2))` }} />
              )}
              <div style={{ position: "absolute", left: 12, bottom: 12, display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ padding: "4px 10px", borderRadius: "var(--r-pill)", background: "rgba(0,0,0,.42)", fontSize: 11.5, fontWeight: 600 }}>{p.name.split(" ")[0]}</span>
                {muted[p.handle] && <span style={{ padding: "4px 9px", borderRadius: "var(--r-pill)", background: "rgba(0,0,0,.42)", fontSize: 11.5 }}>muted</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 8, padding: "16px 24px", flexWrap: "wrap", alignItems: "center" }}>
        <Ctrl on={!muted[me]} onClick={() => setMuted((m) => ({ ...m, [me]: !m[me] }))}
          labelOn="Mic on" labelOff="Mic off" />
        <Ctrl on={!camOff[me]} onClick={() => setCamOff((c) => ({ ...c, [me]: !c[me] }))}
          labelOn="Camera on" labelOff="Camera off" />
        <Ctrl on={sharing} onClick={() => setSharing((s) => !s)} labelOn="Sharing the job" labelOff="Share the job" />
        {/* ⛔ ROUND 14 · S3 · A LEGEND FOR THREE CONTROLS THAT LABEL
            THEMSELVES. "Mic on", "Camera on" and "Share the job" each say what
            their track is doing in the control's own label — that is what
            `labelOn`/`labelOff` are for, two lines up. Eight words explaining a
            thing the buttons had already explained. */}
      </div>

      <AnimatePresence>
        {sharing && brickCode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            transition={{ duration: reduced ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ margin: "0 24px 20px", padding: 20, borderRadius: "var(--r-card)", background: "var(--color-brand-deep2)", display: "grid", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <Label tone="var(--color-oink-2)">The job itself, live for both of you</Label>
                <span className="fig" style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>{brickCode}</span>
              </div>
              <span style={{ fontSize: 15, fontWeight: 650 }}>{brickTitle}</span>
              <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <Label tone="var(--color-oink-2)">Price</Label>
                <input type="range" min={Math.round((brickPrice ?? 10000) * 0.4)} max={Math.round((brickPrice ?? 10000) * 1.8)}
                  value={price} onChange={(e) => setPrice(Number(e.target.value))}
                  style={{ accentColor: "var(--color-brand)", flex: 1, minWidth: 160 }} aria-label="Agreed price" />
                <SpringNum value={price} prefix="£" compact size={24} weight={800} display tone="var(--color-brand)" />
                <Btn size="sm" tone="brand" onClick={() => setWrote((w) => [...w, `Price changed to £${price.toLocaleString("en-GB")}`])}>
                  Write it to the job
                </Btn>
              </div>
              <span style={{ fontSize: 11.5, color: "var(--color-oink-2)", lineHeight: 1.45 }}>
                The job itself. A price changed here changes the record.
              </span>
              <AnimatePresence>
                {wrote.map((w, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: reduced ? 0 : -8 }} animate={{ opacity: 1, x: 0 }}
                    style={{ display: "inline-flex", gap: 9, alignItems: "center", padding: "9px 13px", borderRadius: "var(--r-pill)", background: "rgba(18,183,106,.16)", fontSize: 13, width: "fit-content" }}>
                    <Seal size={15} /> {w} — written through the product's own verb, carrying this call's id
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ⛔ ROUND 10 · §AO2 · THE SCRIBE, BOTTOM LEFT. Driven before building:
          there was NO Clerk in the call at all — the component held zero Clerk
          code. Four of the five things he asked for are a build and are not
          blocked; they are all in `components/CallScribe.tsx`. The fifth, the
          consent clause, is raised in `BRIEF-10.md` §AO2 and is not here. */}
      <div style={{ padding: "0 24px 18px" }}>
        <CallScribe them={participants[1]?.name.split(" ")[0] ?? "The other side"}
          on={notesOn} setOn={setNotesOn} />
      </div>

      <div style={{ padding: "0 24px 22px", display: "flex", gap: 20, flexWrap: "wrap" }}>
        <span style={{ fontSize: 11.5, color: "var(--color-oink-2)", maxWidth: "40ch", lineHeight: 1.45 }}>
          Four is the ceiling; a fifth is refused at the participant row.
        </span>
        <span style={{ fontSize: 11.5, color: "var(--color-oink-2)", maxWidth: "40ch", lineHeight: 1.45 }}>
          Attendance and punctuality write nothing to standing.
        </span>
      </div>
    </div>
  );
}

function Ctrl({ on, onClick, labelOn, labelOff }: { on: boolean; onClick: () => void; labelOn: string; labelOff: string }) {
  return (
    <button type="button" onClick={onClick} style={{
      height: 38, padding: "0 16px", borderRadius: "var(--r-pill)", fontSize: 13, fontWeight: 600,
      background: on ? "rgba(255,255,255,.14)" : "rgba(255,255,255,.05)",
      color: on ? "var(--color-oink)" : "var(--color-oink-2)",
      transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
    }}>{on ? labelOn : labelOff}</button>
  );
}
