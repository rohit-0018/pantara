import * as React from "react";
import Link from "next/link";
import { MobileNav } from "./MobileNav";
import { PageIn } from "./PageIn";
import { Icon } from "./icons";
import { SURFACE_HUE } from "@/lib/palette";

export function Shell({
  children, title, sub, wide, flush, hue,
}: {
  children: React.ReactNode; title?: string; sub?: string; wide?: boolean; flush?: boolean;
  hue?: { solid: string; room: string; deep: string };
}) {
  return (
    /* ⛔ ROUND 15 · §M1 · THE RAIL IS NOT IN HERE ANY MORE. It is in
       `app/layout.tsx`, via `components/Rail.tsx`, where it never remounts —
       so the chrome no longer vanishes on a navigation into a dynamic segment,
       which has no `loading.tsx` of its own and used to fall back to the root
       boundary and a blank sheet.

       What stayed is the TOPBAR, and that is the priced half of the split: the
       crumb is `title`/`sub`/`hue`, nine of which are computed from the page's
       own data — `You are ${meIn.role} here`, `${unread} unread`, a lens's
       name — and a layout renders before the page and does not share its
       fetch. `components/Rail.tsx` carries the count and the reasoning. */
    <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
        <header className="topbar" style={{
          height: "var(--topbar)", background: "var(--color-paper)",
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
          padding: "0 clamp(13px, 2.4vw, 24px)", position: "sticky", top: 0, zIndex: 40,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <MobileNav />
            {/* Raw Materials (3b1f007e) runs a strip under its numbered rail
                reading "You are now entering ( Hello ) section". In a product
                with seventeen places, knowing which one you are standing in is
                worth more than it is on a portfolio, so it sits in the topbar
                where it is always true. */}
            {title && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                {hue && <span aria-hidden style={{ width: 9, height: 9, borderRadius: 3, background: hue.solid, flex: "0 0 auto" }} />}
                {/* ⛔ MEASURED 1.99:1 on every route in the product. */}
                <span className="hide-sm" style={{ fontSize: 13, color: "var(--color-ink-2)", whiteSpace: "nowrap" }}>You are in</span>
                <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.025em", whiteSpace: "nowrap" }}>{title}</span>
              </span>
            )}
            {sub && <span className="hide-sm" style={{ fontSize: 13, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>}
          </div>
          <Link href="/analyst" className="hide-sm"
            style={{
              display: "inline-flex", alignItems: "center", gap: 9, height: 38, padding: "0 16px 0 14px",
              borderRadius: "var(--r-pill)", background: "var(--color-surface)", color: "var(--color-ink-2)", fontSize: 13,
            }}>
            <span style={{ color: SURFACE_HUE.analyst.solid }}><Icon name="analyst" size={16} /></span>
            Ask Pantara anything
            <kbd className="fig" style={{ fontSize: 10, padding: "2px 5px", borderRadius: 5, background: "var(--color-sunk)", color: "var(--color-ink-3)" }}>⌘K</kbd>
          </Link>
        </header>
        <main style={{
          flex: 1, minWidth: 0,
          padding: flush ? 0 : "6px clamp(13px, 2.4vw, 24px) 80px",
          maxWidth: wide ? undefined : 1280, width: "100%",
        }}>
          <PageIn>{children}</PageIn>
        </main>
    </div>
  );
}

export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden style={{ display: "block" }}>
      <rect width="32" height="32" rx="10" fill="var(--color-brand-deep)" />
      <rect x="7" y="7" width="8.5" height="8.5" rx="2.6" fill="var(--color-brand)" />
      <rect x="16.5" y="16.5" width="8.5" height="8.5" rx="2.6" fill="var(--color-verified)" />
      <rect x="16.5" y="7" width="8.5" height="8.5" rx="2.6" fill="#fff" opacity="0.24" />
      <rect x="7" y="16.5" width="8.5" height="8.5" rx="2.6" fill="#fff" opacity="0.24" />
    </svg>
  );
}

export function Wordmark({ size = 17.5 }: { size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
      <Mark size={24} />
      <span className="display" style={{ fontSize: size, letterSpacing: "-0.045em" }}>Pantara</span>
    </span>
  );
}
