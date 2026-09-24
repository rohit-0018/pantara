"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SURFACES, JOBS } from "@/lib/surfaces";
import { surfaceHue } from "@/lib/palette";
import { Icon, type IconName } from "./icons";
import { Label } from "./prim";
import { Mark } from "./Mark";
import { useSignedIn } from "./Who";

/* MOTION SOURCE · the overlay, opened.
   A scrim fades and a panel arrives behind it, both mounted and unmounted under
   AnimatePresence. Taken from Motion's exit-animation pattern,
   motion://examples/react/exit-animation (MotionScore S), which is the same `initial`/`animate`/`exit`
   triple applied to two elements that leave together. Reduced motion drops the
   travel and keeps the fade, so nothing moves and nothing disappears. */

export function MobileNav() {
  /* ⛔ ROUND 32 · P2 · THE SHEET IS THE MEMBER NAV'S PHONE FORM, SO IT GATES THE
     SAME WAY THE WIDE ONE DOES. *Round 29 `N1` put `{handle && <Nav …/>}` in
     `Rail`: the member nav belongs to a member. This mapped all 21 `SURFACES`
     with NO reference to a session, and twenty of the twenty-one bounce a
     visitor straight back — below 900px, which is how most strangers arrive.*
     ⛔ **AND IT IS INVISIBLE TO A STATIC READ:** *the sheet is
     `<AnimatePresence>{open && …}`, so a cookieless `GET /enter` contains zero
     `href="/work"`. It has to be PRESSED, not fetched.*
     ⚑ **Not `wayTo` here.** *Twenty-one tiles that each lead to a sign-in is a
     nav that has become a form. A visitor already has the public bar —
     Pantara · Market · How it holds · Sign in · Join — and that is the chrome
     that belongs to them.* */
  const signedIn = useSignedIn();
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const path = usePathname();
  const reduced = useReducedMotion();

  React.useEffect(() => setMounted(true), []);
  React.useEffect(() => { setOpen(false); }, [path]);
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  /* Portalled to the body — the top bar is sticky, so an overlay inside it can
     never rise above the page content. */
  const sheet = (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
            onClick={() => setOpen(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(22,12,39,.5)", backdropFilter: "blur(5px)", zIndex: 120 }}
          />
          <motion.div
            initial={{ x: reduced ? 0 : -300, opacity: reduced ? 0 : 1 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: reduced ? 0 : -300, opacity: reduced ? 0 : 1 }}
            transition={{ type: "spring", stiffness: 330, damping: 34 }}
            style={{
              position: "fixed", left: 0, top: 0, bottom: 0, width: "min(300px, 86vw)", zIndex: 121,
              background: "var(--color-paper)", overflowY: "auto", overscrollBehavior: "contain", padding: "18px 0 32px",
            }}
          >
            <div style={{ padding: "0 18px 18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
                <Mark size={26} />
                <span className="display" style={{ fontSize: 17.5 }}>Pantara</span>
              </span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close"
                style={{ width: 34, height: 34, borderRadius: 10, background: "var(--color-surface)", display: "grid", placeItems: "center" }}>
                <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden><path d="M2 2l9 9M11 2L2 11" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
              </button>
            </div>
            {JOBS.map((g) => (
              <div key={g} style={{ display: "grid", gap: 6, marginBottom: 18 }}>
                <Label style={{ padding: "0 18px" }}>{g}</Label>
                {SURFACES.filter((s) => s.job === g).map((s) => {
                  const h = surfaceHue(s.slug);
                  const on = path === `/${s.slug}`;
                  return (
                    <Link key={s.slug} href={`/${s.slug}`}
                      style={{
                        minHeight: 46, display: "flex", alignItems: "center", gap: 12, margin: "0 12px",
                        padding: "9px 12px", borderRadius: 14, fontSize: 15, fontWeight: 600,
                        background: on ? h.room : undefined, color: on ? h.deep : "var(--color-ink)",
                      }}>
                      <span style={{ width: 30, height: 30, borderRadius: "var(--r-xs)", background: h.room, color: h.solid, display: "grid", placeItems: "center" }}>
                        <Icon name={s.icon as IconName} size={17} />
                      </span>
                      {s.name}
                    </Link>
                  );
                })}
              </div>
            ))}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  /* ⛔ NOT ON THE SCREEN FOR A VISITOR — hook order first, so the early return
     sits below every `useState` and `useEffect` this component holds. */
  if (!signedIn) return null;

  return (
    <>
      <button type="button"
        className="mobile-only" onClick={() => setOpen(true)} aria-label="Open navigation"
        style={{ width: 38, height: 38, borderRadius: "var(--r-xs)", background: "var(--color-surface)", display: "none", alignItems: "center", justifyContent: "center" }}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <rect y="2" width="14" height="1.6" rx="0.8" fill="currentColor" />
          <rect y="6.2" width="14" height="1.6" rx="0.8" fill="currentColor" />
          <rect y="10.4" width="14" height="1.6" rx="0.8" fill="currentColor" />
        </svg>
      </button>
      {mounted ? createPortal(sheet, document.body) : null}
      <style>{`@media (max-width: 900px) { .mobile-only { display: inline-flex !important; } }`}</style>
    </>
  );
}
