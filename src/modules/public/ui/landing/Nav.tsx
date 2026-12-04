"use client";
// The front door's own bar (the user, 2026-12-01: "a separate navbar just for the welcome page, not the one for internal pages; more
// stylish, section names as nav items, keep sign in, join and the theme toggle, fixed at the top; an awesome mobile nav as well"; then
// "looks extremely bad"; "remove the section names from the desktop navbar, keep them only on mobile"). Two floating chips, never a strip:
// the name at the left (its mark plays under the pointer) and the ways in at the right; over the ink rooms (the opening, the close) they
// turn to glass. On a narrow window a menu button joins them, and the menu opens as a circle growing from it: the sections as numbered
// rows, rising in turn, the one being read lit, the page standing still behind them. Every name is a jump within the page, carried by its
// smooth scroll (./LandingShell).
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Mark } from "@/ui/Mark";
import { ThemeSwitch } from "@/ui/ThemeSwitch";
import { EASE } from "./Bits";

/** The page's sections, by the id each carries, in the order they come. */
export const SECTIONS = [["how", "How it works"], ["studio", "Try the Studio"], ["sides", "Two sides"], ["ai", "Pantara AI"], ["verticals", "Verticals"], ["trust", "What you get"], ["places", "Places"], ["plans", "Plans"], ["questions", "FAQ"]] as const;
/** Said when something the bar reads changed without a scroll: the opening's room has come up under it. */
export const NAV_CHECK = "lp-nav-check";
/** Said to hold the page still (true) or let it scroll again (false), for the menu. */
export const PAGE_LOCK = "lp-lock";

const hold = (still: boolean) => {
  document.documentElement.classList.toggle("lp-locked", still);
  window.dispatchEvent(new CustomEvent(PAGE_LOCK, { detail: still }));
};
const AT = "calc(100% - 40px) 40px"; // the menu grows from its button
const GO = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

export function Nav({ night }: { night: boolean }) {
  const [dark, setDark] = useState(false);
  const [on, setOn] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  // what is under the bar: an ink room or the page; and near the top, no section yet
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      if (window.scrollY < window.innerHeight * 0.5) setOn(null);
      const under = document.elementsFromPoint(window.innerWidth / 2, 40).find((el) => !el.closest(".lp-nav"));
      setDark(!!under?.closest("[data-nav-dark]"));
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(read); };
    ask();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    window.addEventListener(NAV_CHECK, ask);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); window.removeEventListener(NAV_CHECK, ask); };
  }, []);
  // the section crossing the middle of the window is the one lit in the menu
  useEffect(() => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setOn(e.target.id); }, { rootMargin: "-45% 0px -50% 0px" });
    for (const [id] of SECTIONS) { const el = document.getElementById(id); if (el) io.observe(el); }
    return () => io.disconnect();
  }, []);
  // the menu: Escape closes it; the page is let go however it closes
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { hold(false); setOpen(false); } };
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("keydown", esc); hold(false); };
  }, [open]);
  const toggle = () => { hold(!open); setOpen(!open); };
  const close = () => { hold(false); setOpen(false); }; // let go before the jump, so the smooth scroll can carry it
  return (
    <>
      <header role="banner" className="lp-nav" data-dark={dark || open || undefined}>{/* the page's banner: it sits in <main>, where a header is not one by itself, and the frame's own bar is hidden here */}
        <a href="#top" onClick={close} className="lp-chip lp-brand mark-loop"><Mark size={30} className="lp-nav-mark" />Pantara</a>
        <div className="lp-chip lp-actions">
          <span className="lp-theme"><ThemeSwitch night={night} /></span>
          <Link href="/enter" aria-label="Sign in" className="lp-signin"><span className="lp-roll" data-t="Sign in"><span>Sign in</span></span></Link>
          <Link href="/join" aria-label="Join" className="lp-btn lp-btn-brand lp-btn-sm"><span className="lp-roll" data-t="Join"><span>Join</span></span></Link>
          <button type="button" className="lp-burger" aria-expanded={open} aria-controls="lp-menu" aria-label={open ? "Close the menu" : "Open the menu"} onClick={toggle}><span /><span /></button>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <m.div key="menu" id="lp-menu" role="dialog" aria-modal="true" aria-label="Menu" className="lp-menu"
            initial={{ clipPath: `circle(0% at ${AT})` }} animate={{ clipPath: `circle(150% at ${AT})` }} exit={{ clipPath: `circle(0% at ${AT})` }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}>
            <nav aria-label="On this page" className="lp-menu-list">
              {SECTIONS.map(([id, label], i) => (
                <span key={id} className="lp-menu-row">
                  <m.a href={`#${id}`} onClick={close} data-on={on === id || undefined} className="lp-menu-link"
                    initial={{ y: "110%" }} animate={{ y: "0%", transition: { duration: 0.7, ease: EASE, delay: 0.2 + i * 0.05 } }} exit={{ y: "-110%", transition: { duration: 0.3, ease: EASE } }}>
                    <span className="lp-menu-n">0{i + 1}</span>{label}<span className="lp-menu-go">{GO}</span>
                  </m.a>
                </span>
              ))}
            </nav>
            <m.div className="lp-menu-foot" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay: 0.55 } }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
              <Link href="/enter" aria-label="Sign in" className="lp-btn lp-btn-glass"><span className="lp-roll" data-t="Sign in"><span>Sign in</span></span></Link>
              <Link href="/join" aria-label="Join" className="lp-btn lp-btn-brand"><span className="lp-roll" data-t="Join"><span>Join</span></span></Link>
              <p className="lp-menu-line">Ask anyone for anything. Do anything for anyone.</p>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
