"use client";
import * as React from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, Reorder, useReducedMotion } from "motion/react";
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

  const dialog = React.useRef<HTMLDivElement>(null);
  /* whatever had focus when this opened — captured rather than passed, because
     `Btn` is a shared component and does not take a ref */
  const opener = React.useRef<HTMLElement | null>(null);

  /* Escape closes it, focus moves into it on open and back to the control that
     opened it on close, and Tab cycles inside rather than walking out of the
     modal into the page behind it. */
  React.useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); setOpen(false); opener.current?.focus(); return; }
      if (e.key !== "Tab" || !dialog.current) return;
      const f = dialog.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])',
      );
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); opener.current?.focus(); };
  }, [open]);

  const toggle = (c: string) =>
    setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));

  /* ⛔ ROUND THREE §2 · THIS WAS LABELLED `sha256:` AND IT IS SIXTY-FOUR BITS.
     `hash()` returns a 32-bit integer, so two of them printed as sixteen hex
     characters and called SHA-256, which is 256 bits and sixty-four characters.
     Measured on the page: `sha256:143d2478349c5aae`. On a document whose entire
     function is to be checkable BY SOMEBODY OUTSIDE THIS PRODUCT, the one
     cryptographic claim it made was false to anybody who knows what the word
     means — and it is the kind of false that a reader who does not know cannot
     catch. It is named for what it is. The width is unchanged; only the claim
     is, because widening it would be a second lie about how it was computed. */
  const digest = `pantara-digest-64:${hash(handle + picked.join("|")).toString(16).padStart(8, "0")}${hash(picked.join("|") + handle).toString(16).padStart(8, "0")}`;

  /* ⛔ A CREDENTIAL IS ISSUED BY ITS SUBJECT AND BY NOBODY ELSE.
     Somebody else's record says what the document is, what it would contain,
     and who can make one. It does not offer to make it. */
  if (!isMe) {
    return (
      <Panel pad={false}>
        {/* ⛔ ROUND 10 · §AO1 · "143 public" in the head and "143 of their
            confirmed rows are public" forty pixels below it. One fact, twice,
            inside one panel — and his complaint about this page is that it is
            "a lot of small text… all over the place". The sentence keeps it. */}
        <PanelHead title="Portable credential" />
        <div style={{ padding: 12, display: "grid", gap: 9 }}>
          {/* ⛔ ROUND 10 · §AK · SEVENTY-TWO WORDS, AND A THIRD OF THEM WERE
              ABOUT THIS PANEL'S OWN LACK OF A BUTTON. "You can ask for one.
              There is no control here that issues it." was written when this
              was the only document-shaped object on the record; there is now an
              ATTACHED section directly above it with real documents and a real
              control, so a paragraph explaining why this one has neither reads
              as an apology rather than as a rule. The rule survives — only they
              can issue it — and the count survives, because it is the figure
              somebody deciding whether to ask actually needs. */}
          <Micro style={{ color: "var(--color-ink-3)", lineHeight: 1.5 }}>
            {subject?.name ?? handle} can export their confirmed deliveries as a document that reads outside
            Pantara.<strong style={{ fontWeight: 650, color: "var(--color-ink-2)" }}> Only they can issue it.</strong>
          </Micro>
          <Micro style={{ color: "var(--color-ink-3)" }}>
            <span className="fig" style={{ fontWeight: 650, color: "var(--color-ink-2)" }}>{rows.length}</span> of their
            rows are public and would be in it. Rows scoped to a room are not.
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
            /* ⛔ ROUND 16 · J3 · THE ROW IS NO LONGER ONE BUTTON, AND THIS IS
               THE THIRTY-TWO CODES `npm run job` FOUND GOING NOWHERE ON A
               RECORD. The whole row was a `<button>` that toggled selection, so
               the job code inside it — the identifier of the thing you are
               deciding whether to disclose — could not be a door, because an
               anchor cannot live inside a button.

               ⚑ AND IT IS THE PLACE WHERE THE DOOR MATTERS MOST. This is the
               list where a member picks which deliveries a stranger will see.
               Deciding that without being able to open the job and look at it
               is deciding blind. The tick stays a button and the code becomes a
               link beside it; the title still toggles, so the row reads and
               behaves exactly as it did for anybody who was not trying to
               check what they were about to publish. */
            return (
              <div key={b.code}
                style={{
                  display: "grid", gridTemplateColumns: "32px 62px minmax(0,1fr) auto", gap: 8, alignItems: "center",
                  padding: "2px 8px", background: on ? "var(--color-sunk)" : "transparent",
                  borderBottom: "1px solid var(--color-line-2)", textAlign: "left",
                }}>
                {/* ⛔ THE MARK IS 11px AND THE TARGET IS 32. Splitting the row
                    turned a decorative square into a real control, and walk
                    rule 5 caught it on all thirty-two rows at 390: a tick a
                    thumb cannot hit is a tick nobody uses. The square keeps its
                    size; the button around it is the size of a finger. */}
                <button type="button" onClick={() => toggle(b.code)} aria-pressed={on}
                  aria-label={`${on ? "Leave out" : "Include"} ${b.code}`}
                  style={{ width: 32, height: 32, display: "grid", placeItems: "center", background: "none", border: 0, padding: 0, cursor: "pointer" }}>
                  <span style={{ width: 11, height: 11, border: `1px solid ${on ? "var(--color-ink)" : "var(--color-line)"}`, background: on ? "var(--color-ink)" : "transparent", display: "block" }} />
                </button>
                <Link href={`/brick/${b.code}`} className="hoverable"><Fig value={b.code} size={10} /></Link>
                <button type="button" onClick={() => toggle(b.code)}
                  style={{ fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--color-ink-2)", textAlign: "left", background: "none", border: 0, padding: 0, font: "inherit", cursor: "pointer" }}>{b.title}</button>
                <Money gbp={totalGbp(b.consideration)} size={10} weight={400} />
              </div>
            );
          })}
        </div>
        {/* ─── ROUND 13 · §④ · THE ORDER OF A CREDENTIAL IS THE OWNER'S ────
            ⛔ INVENTED, and it closes a real hole rather than decorating one.
            The picker wrote `picked` in TOGGLE order, and the issued document
            printed it in that order — so the first entry a counterparty reads
            was whichever row the owner happened to tap first. A credential is a
            claim you are making about yourself; which entry leads it is the
            single most consequential thing about it, and nothing in this
            product let anybody choose.

            MOTION SOURCE · Motion's `Reorder`, motion://docs/react/react-reorder
            — `Reorder.Group` + `Reorder.Item` with `axis="y"`, which drives the
            drag AND the layout projection that makes the other rows give way.
            `Reorder` had ZERO uses in this product; `BRIEF-13.md` F5 names drag
            and layout projection as two of the six families where the
            distinctness is.

            AMPLITUDE, declared and measured (F2) · a row is 26px tall and the
            list runs to 32 of them, so a single drag travels up to 832px — the
            largest pointer-driven displacement in the product.

            ⛔ AT REST it is a complete, readable, ordered list with a grab
            handle. Nothing is hidden, nothing starts off-screen, and with no
            pointer at all the order is the order the entries were ticked in,
            which is what it has always been. */}
        {picked.length > 1 && (
          <div style={{ display: "grid", gap: 5 }}>
            <Micro style={{ color: "var(--color-ink-3)" }}>The document reads in this order. Drag to change it.</Micro>
            <Reorder.Group axis="y" values={picked} onReorder={setPicked}
              style={{ display: "grid", gap: 2, listStyle: "none", margin: 0, padding: 0, maxHeight: 132, overflowY: "auto", overscrollBehavior: "contain" }}>
              {picked.map((c, i) => {
                const b = rows.find((x) => x.code === c);
                if (!b) return null;
                return (
                  <Reorder.Item key={c} value={c} className="cred-order">
                    <span className="fig cred-order-n">{i + 1}</span>
                    <span aria-hidden className="cred-order-grip">⠿</span>
                    <Fig value={b.code} size={10} />
                    <span className="cred-order-t">{b.title}</span>
                  </Reorder.Item>
                );
              })}
            </Reorder.Group>
          </div>
        )}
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
            {/* ⛔ ROUND THREE §3 · THE DIALOG TRAPPED NOBODY AND ESCAPE DID
                NOTHING. `role="dialog"` with no `onKeyDown`, no focus move, no
                focus trap and no `aria-modal` — measured, after Escape
                `document.querySelector('[role=dialog]')` was still present. The
                scrim closed on a click and the Close button worked; the keyboard
                had no way out of the one modal on the tab, on the object a
                member hands to somebody outside this product. */}
            <motion.div
              role="dialog" aria-modal="true" aria-label="Portable credential"
              ref={dialog} tabIndex={-1}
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
                  <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>pantara:member:{handle}</span>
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
                            <Fig value={b.code} size={11.5} />
                          </span>
                          <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{date(b.verifiedAt ?? b.deadline)}</span>
                        </div>
                        <span style={{ fontSize: 13 }}>{b.title}</span>
                        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                          {/* ⛔ ROUND THREE §1 · THE DOCUMENT CONTRADICTED ITS
                              OWN DISCLOSURE CLAUSE, FOUR LINES APART. It printed
                              "Nothing beyond the band: no count, no standing, no
                              counterparties" — and printed the counterparty's
                              NAME on every entry above it. Read out of the DOM,
                              verbatim: "… Accepted by Lucía Fernández-Ortiz …
                              Accepted by Priya Raghunathan … What this document
                              does not say · Nothing beyond the band: no count,
                              no standing, no counterparties."
                              Standing rule 7: a refusal names its own clause.
                              This one named a clause the same document broke
                              twice, on the one object this product makes FOR
                              PEOPLE OUTSIDE IT. The clause is not wrong — the
                              entries were. A class is not a name: "a company"
                              tells a reader what kind of party accepted the
                              work without telling them which one. */}
                          <Micro>Price band {bandOf(totalGbp(b.consideration))}</Micro>
                          <Micro>Accepted by {MEMBER_BY_HANDLE[b.issuer]?.kind === "organisation" ? "an organisation" : "an individual"}</Micro>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ display: "grid", gap: 5, borderTop: "1px solid var(--color-line)", paddingTop: 12 }}>
                  <Micro>What this document does not say</Micro>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                    Nothing beyond what is listed. No standing score, no counterparty
                    names, no total of the work this member has done, and no entry
                    they did not choose to put in.
                  </span>
                </div>
                <div style={{ display: "grid", gap: 4 }}>
                  <Micro>Digest</Micro>
                  <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-2)", wordBreak: "break-all" }}>{digest}</span>
                  {/* the clause says "no count" and this line was a count. It
                      is a count OF THIS DOCUMENT'S OWN ENTRIES, which is what
                      binds it — so the clause says what it actually withholds:
                      a count of the member's work. */}
                  <Micro style={{ color: "var(--color-ink-3)" }}>Issued {date(NOW)} · binds exactly the {picked.length} {picked.length === 1 ? "entry" : "entries"} listed above and nothing else</Micro>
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
