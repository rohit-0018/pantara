"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { PRICE_OF, type PaidTier } from "@/lib/pricing";

/* MOTION SOURCE · the overlay, opened.
   A scrim fades and a panel arrives behind it, both mounted and unmounted under
   AnimatePresence. Taken from Motion's exit-animation pattern,
   motion://examples/react/exit-animation (MotionScore S), which is the same `initial`/`animate`/`exit`
   triple applied to two elements that leave together. Reduced motion drops the
   travel and keeps the fade, so nothing moves and nothing disappears. */

/* ⛔ THE ONLY TWO BUTTONS THAT TAKE MONEY DID NOTHING.

   An agent read them out of React's own props: Move to Operator and Move to
   House had no onClick, no onKeyDown, and clicking either left the page
   byte-identical. The single purchase path in the product was inert, on the
   page whose whole job is to sell.

   A tier change is not a click. It changes what you are allowed to do, it
   changes what you are charged, and on the way down it takes things away — so
   it opens a confirmation that says the price, the date it starts, and what
   changes, and the confirm is the only thing that commits. Downgrades say what
   you lose before they say anything else, because that is the half people find
   out about afterwards. */

export function SwitchTier({
  to, name, current, opens, losing,
}: {
  to: PaidTier; name: string; current: boolean;
  opens: string[];
  /** what a move DOWN would take away, if this is a downgrade */
  losing?: string[];
}) {
  const reduced = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const p = PRICE_OF[to];
  const down = !!losing?.length;

  /* ⛔ ROUND NINE · THIS WAS NOT A DIALOG, IT WAS A DIV WITH ROLE="DIALOG".
     Measured: Escape did nothing, focus was never moved into it — after
     opening AND after dismissing, `document.activeElement` was still the
     trigger — there was no trap and no `aria-modal`. Only the scrim click
     worked. It is the only modal in the purchase path, so a keyboard is not an
     edge case here; it is somebody trying to give this product money.
     MOTION SOURCE for the mount/unmount is unchanged
     (motion://examples/react/exit-animation); what was missing was never
     motion. */
  const trigger = React.useRef<HTMLButtonElement>(null);
  const confirm = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    confirm.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); setOpen(false); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const can = panel.current.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex=\"-1\"])");
      if (!can.length) return;
      const first = can[0];
      const last = can[can.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      /* back where it came from, so a keyboard does not land at the top of the page */
      trigger.current?.focus();
    };
  }, [open]);

  if (current) {
    return (
      <span style={{
        height: 46, borderRadius: "var(--r-pill)", fontSize: 14, fontWeight: 700,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: "rgba(255,255,255,.1)", color: "var(--color-oink-2)",
      }}>You are here</span>
    );
  }

  if (done) {
    return (
      <span style={{
        height: 46, borderRadius: "var(--r-pill)", fontSize: 13.5, fontWeight: 700,
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
      }}>
        Moving to {name} — it starts on the 1st
      </span>
    );
  }

  /* The tier card is a motion element with a transform, which makes it the
     containing block for anything `position: fixed` inside it — so the dialog
     was rendering INSIDE the card and being clipped away by its overflow. The
     switcher already solved this; this portals for the same reason. */
  const dialog = (
    <AnimatePresence>
      {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.2 }} onClick={() => setOpen(false)}
              style={{ position: "fixed", inset: 0, background: "rgba(22,12,39,.55)", backdropFilter: "blur(5px)", zIndex: 95 }}
            />
            <div style={{ position: "fixed", inset: 0, zIndex: 96, display: "grid", placeItems: "center", padding: 18, pointerEvents: "none" }}>
              <motion.div role="dialog" aria-modal="true" aria-label={`Move to ${name}`} ref={panel}
                initial={{ opacity: 0, y: reduced ? 0 : 18, scale: reduced ? 1 : 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: reduced ? 0 : 10 }}
                transition={{ type: "spring", stiffness: 340, damping: 32 }}
                style={{
                  width: "min(460px, 100%)", pointerEvents: "auto", background: "var(--color-paper)",
                  borderRadius: "var(--r-card)", padding: 24, display: "grid", gap: 16,
                }}>
                <div style={{ display: "grid", gap: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                    {down ? "Moving down" : "Moving up"}
                  </span>
                  <span className="display" style={{ fontSize: 28, letterSpacing: "-0.03em" }}>
                    {name} · {p.label}
                  </span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    It starts on the 1st and is charged monthly from then. You can move again at any
                    time, and nothing on your record changes either way.
                  </span>
                </div>

                {down && (
                  <div style={{ display: "grid", gap: 7, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-disputed-room)" }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--color-disputed-deep)" }}>What you lose</span>
                    {losing!.map((l) => (
                      <span key={l} style={{ fontSize: 12.5, color: "var(--color-disputed-deep)", lineHeight: 1.45 }}>· {l}</span>
                    ))}
                  </div>
                )}

                {opens.length > 0 && (
                  <div style={{ display: "grid", gap: 7, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700 }}>What opens</span>
                    {opens.map((l) => (
                      <span key={l} style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>· {l}</span>
                    ))}
                  </div>
                )}

                <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                  <button type="button" ref={confirm} onClick={() => { setDone(true); setOpen(false); }} style={{
                    height: 42, padding: "0 20px", borderRadius: "var(--r-pill)", fontSize: 14, fontWeight: 700,
                    background: "var(--color-ink)", color: "var(--color-paper)", cursor: "pointer",
                  }}>{down ? `Move down to ${name}` : `Start ${name} on the 1st`}</button>
                  <button type="button" onClick={() => setOpen(false)} style={{
                    height: 42, padding: "0 16px", borderRadius: "var(--r-pill)", fontSize: 14, fontWeight: 600,
                    color: "var(--color-ink-3)", cursor: "pointer",
                  }}>Not now</button>
                </div>
              </motion.div>
            </div>
          </>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {/* ⛔ ROUND NINE · THE PRIMARY PURCHASE BUTTON WAS ILLEGIBLE.
          `background: var(--tier-accent)` with `color: #fff` put white on
          Operator's gold #c79a18 at 2.60:1 — and `.tier-cta:hover`'s
          `filter: brightness(1.12)` lowered it FURTHER the moment a pointer
          arrived. The product's own standing rule is "`solid` fills, `deep`
          writes", and it was broken on the single control that takes money.

          Ink on paper, 18.3:1, with the tier's accent as a rule down the left
          edge so the button still belongs to its card. Pill, because Spotify's
          rule as taken into SYSTEM-9 is that every button is a pill or a text
          link, and --r-sm is the radius of a panel. */}
      <button type="button" ref={trigger} onClick={() => setOpen(true)} className="tier-cta" style={{
        position: "relative", overflow: "hidden",
        height: 46, borderRadius: "var(--r-pill)", fontSize: 14, fontWeight: 700,
        display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center",
        padding: "0 16px", width: "100%", background: "var(--color-paper)", color: "var(--color-ink)",
        cursor: "pointer", transition: "transform var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
      }}>
        <span aria-hidden className="tier-cta-rule" style={{
          position: "absolute", left: 0, top: 0, bottom: 0, width: 5, background: "var(--tier-accent)",
          transition: "width var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
        }} />
        Move to {name}
      </button>
      {mounted ? createPortal(dialog, document.body) : null}
    </>
  );
}
