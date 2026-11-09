"use client";
// A link to a place on the same page ("Take it" → the act card) that moves focus there, not only the scroll, so a keyboard and a
// screen reader land on the card; Space presses it as Enter does, since it is drawn as a button (25 X-10). The target has tabIndex -1.
export function JumpLink({ href, className, children }: { href: `#${string}`; className?: string; children: React.ReactNode }) {
  const go = () => {
    const el = document.getElementById(href.slice(1));
    if (!el) return false;
    if (el instanceof HTMLDetailsElement) el.open = true; // a folded place opens as it is landed on ("Propose a different offer" → its form)
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    history.replaceState(history.state, "", href);
    return true;
  };
  return <a href={href} className={className} onClick={(e) => { if (go()) e.preventDefault(); }} onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); go(); } }}>{children}</a>;
}
