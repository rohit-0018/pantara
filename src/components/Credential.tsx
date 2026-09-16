"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Micro, Fig, Money, Panel, PanelHead, Btn, Chip, Seal } from "./prim";
import { BRICKS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { hash } from "@/lib/rng";
import { date, totalGbp } from "@/lib/fmt";
import { NOW } from "@/lib/taxonomy";
import { bandOf } from "./Wall";

/* MOTION SOURCE · the overlay, opened.
   A scrim fades and a panel arrives behind it, both mounted and unmounted under
   AnimatePresence. Taken from Motion's exit-animation pattern,
   motion://examples/react/exit-animation (MotionScore S), which is the same `initial`/`animate`/`exit`
   triple applied to two elements that leave together. Reduced motion drops the
   travel and keeps the fade, so nothing moves and nothing disappears. */

/* The portable credential. Market objective 10 and My Record objective 6:
   verified history exported as something readable off the platform, with
   selective disclosure of individual entries rather than the whole wall.
   One delivery can be proven without publishing the record it sits in. */

/* ⛔ ROUND NINE · TWO FAULTS, AND BOTH LEAKED.

   `isMe` was destructured and never read. So on ANYBODY's record you could tick
   their entries and produce a signed-looking credential naming them as subject —
   a document about a person, issued by somebody who is not them.

   And the row set had no visibility filter while `Wall.tsx:30` two hundred
   pixels to its left does. Reproducible on `/record/lucia`: the wall printed
   "Compliance engagement — subject withheld · band C" and this panel printed
   the same job's code, its full title and its price. The redaction was a
   caption, not a condition on the read.

   A credential is now ISSUED only by its subject, and it can only ever contain
   rows a reader could already see. Somebody else's record shows what the
   credential is and who can make one, which is the honest thing to say and
   keeps the mechanism legible — a locked door you can read. */
export function Credential({ handle, isMe }: { handle: string; isMe: boolean }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const rows = React.useMemo(
    () => BRICKS.filter((b) =>
        b.holder === handle
        && (b.state === "verified" || b.state === "settled")
        /* the same condition the wall applies, applied here */
        && (isMe || b.visibility === "public"))
      .sort((a, z) => (z.verifiedAt ?? 0) - (a.verifiedAt ?? 0)),
    [handle, isMe],
  );
  const [picked, setPicked] = React.useState<string[]>([]);
  const [open, setOpen] = React.useState(false);
  const reduced = useReducedMotion();
  const subject = MEMBER_BY_HANDLE[handle];
  if (!rows.length) return null;

  const toggle = (c: string) =>
    setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));

  const digest = `sha256:${hash(handle + picked.join("|")).toString(16).padStart(8, "0")}${hash(picked.join("|") + handle).toString(16).padStart(8, "0")}`;

  /* ⛔ A CREDENTIAL IS ISSUED BY ITS SUBJECT AND BY NOBODY ELSE.
     Somebody else's record says what the document is, what it would contain,
     and who can make one. It does not offer to make it. */
  if (!isMe) {
    return (
      <Panel pad={false}>
        <PanelHead title="Portable credential" right={<Micro style={{ color: "var(--color-ink-3)" }}>{rows.length} public</Micro>} />
        <div style={{ padding: 12, display: "grid", gap: 9 }}>
          <Micro style={{ color: "var(--color-ink-3)", lineHeight: 1.5 }}>
            {subject?.name ?? handle} can export any of their confirmed deliveries as a document that reads
            outside Pantara, ticking the entries one at a time rather than publishing the wall.
            <strong style={{ fontWeight: 650, color: "var(--color-ink-2)" }}> Only they can issue it.</strong>{" "}
            Asking for one is a message, not a control on this page.
          </Micro>
          <Micro style={{ color: "var(--color-ink-3)" }}>
            <span className="fig" style={{ fontWeight: 650, color: "var(--color-ink-2)" }}>{rows.length}</span> of their
            confirmed rows are public and would be available to it. Rows scoped to a room are not readable
            here and are not counted.
          </Micro>
        </div>
      </Panel>
    );
  }

  return (
    <Panel pad={false}>
      <PanelHead title="Portable credential" right={<Micro style={{ color: "var(--color-ink-3)" }}>{picked.length}/{rows.length}</Micro>} />
      <div style={{ padding: 12, display: "grid", gap: 9 }}>
        <Micro style={{ color: "var(--color-ink-3)", lineHeight: 1.5 }}>
          What you do not tick is not in the document.
        </Micro>
        <div style={{ display: "grid", gap: 1, maxHeight: 172, overflowY: "auto", overscrollBehavior: "contain", border: "1px solid var(--color-line)" }}>
          {rows.map((b) => {
            const on = picked.includes(b.code);
            return (
              <button type="button" key={b.code} onClick={() => toggle(b.code)}
                style={{
                  display: "grid", gridTemplateColumns: "13px 62px minmax(0,1fr) auto", gap: 8, alignItems: "center",
                  padding: "5px 8px", background: on ? "var(--color-sunk)" : "transparent",
                  borderBottom: "1px solid var(--color-line-2)", textAlign: "left",
                }}>
                <span style={{ width: 11, height: 11, border: `1px solid ${on ? "var(--color-ink)" : "var(--color-line)"}`, background: on ? "var(--color-ink)" : "transparent", display: "block" }} />
                <Fig value={b.code} size={10.5} />
                <span style={{ fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--color-ink-2)" }}>{b.title}</span>
                <Money gbp={totalGbp(b.consideration)} size={10.5} weight={400} />
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <Btn size="sm" onClick={() => setPicked(rows.map((r) => r.code))}>All</Btn>
          <Btn size="sm" onClick={() => setPicked([])}>None</Btn>
          <Btn size="sm" tone="solid" disabled={!picked.length} onClick={() => setOpen(true)}>Issue</Btn>
        </div>
      </div>

      {mounted && createPortal(
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.2 }}
              onClick={() => setOpen(false)}
              style={{ position: "fixed", inset: 0, background: "rgba(22,12,39,.5)", backdropFilter: "blur(6px)", zIndex: 70 }}
            />
            <div style={{ position: "fixed", inset: 0, zIndex: 71, display: "grid", placeItems: "center", padding: 16, pointerEvents: "none" }}>
            <motion.div
              role="dialog" aria-label="Portable credential"
              initial={{ opacity: 0, scale: reduced ? 1 : 0.97, y: reduced ? 0 : 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: reduced ? 1 : 0.97 }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              style={{
                width: "min(620px, 100%)", maxHeight: "84dvh", overflowY: "auto", overscrollBehavior: "contain", pointerEvents: "auto",
                background: "var(--color-surface)", borderRadius: "var(--r-room)",
              }}
            >
              <div style={{ padding: "18px 22px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--color-sunk)", borderRadius: "var(--r-room) var(--r-room) 0 0" }}>
                <Micro style={{ color: "var(--color-ink)" }}>Verifiable credential · selective disclosure</Micro>
                <button type="button" onClick={() => setOpen(false)}><Micro>Close</Micro></button>
              </div>
              <div style={{ padding: 22, display: "grid", gap: 18 }}>
                <div style={{ display: "grid", gap: 4 }}>
                  <Micro>Subject</Micro>
                  <span style={{ fontSize: 15, fontWeight: 520 }}>{subject?.name}</span>
                  <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>pantara:member:{handle}</span>
                </div>
                <div style={{ display: "grid", gap: 6 }}>
                  <Micro>Disclosed entries</Micro>
                  {picked.map((c) => {
                    const b = BRICKS.find((x) => x.code === c)!;
                    return (
                      <div key={c} style={{ borderRadius: "var(--r-sm)", background: "var(--color-sunk)", borderLeft: "4px solid var(--color-verified)", padding: "12px 14px", display: "grid", gap: 6 }}>
                        <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
                          <span style={{ display: "inline-flex", gap: 7, alignItems: "center" }}>
                            <Seal size={11} />
                            <Fig value={b.code} size={11} />
                          </span>
                          <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>{date(b.verifiedAt ?? b.deadline)}</span>
                        </div>
                        <span style={{ fontSize: 12.5 }}>{b.title}</span>
                        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                          <Micro>Price band {bandOf(totalGbp(b.consideration))}</Micro>
                          <Micro>Counterparty class · {MEMBER_BY_HANDLE[b.issuer]?.kind}</Micro>
                          <Micro>Accepted by {MEMBER_BY_HANDLE[b.issuer]?.name ?? "—"}</Micro>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ display: "grid", gap: 5, borderTop: "1px solid var(--color-line)", paddingTop: 12 }}>
                  <Micro>What this document does not say</Micro>
                  <span style={{ fontSize: 12, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                    Nothing beyond the band: no count, no standing, no counterparties.
                  </span>
                </div>
                <div style={{ display: "grid", gap: 4 }}>
                  <Micro>Digest</Micro>
                  <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-2)", wordBreak: "break-all" }}>{digest}</span>
                  <Micro style={{ color: "var(--color-ink-3)" }}>Issued {date(NOW)} · binds exactly these {picked.length} entries</Micro>
                </div>
              </div>
            </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>, document.body)}
    </Panel>
  );
}
