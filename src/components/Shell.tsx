import * as React from "react";
import Link from "next/link";
import { Nav } from "./Nav";
import { MobileNav } from "./MobileNav";
import { PageIn } from "./PageIn";
import { MemberName } from "./prim";
import { Avatar } from "./Picture";
import { Icon } from "./icons";
import { MarkLoop } from "./Mark";
import { CreditMeter } from "./Credits";
import { creditsOf } from "@/lib/credits";
import { ME, BRICKS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { THREADS, REQUESTS, CALLS } from "@/lib/content";
import { NOW } from "@/lib/taxonomy";
import { SURFACE_HUE } from "@/lib/palette";
import { findIndex } from "@/lib/find";

function counts(): Record<string, number> {
  const unread = THREADS.filter((t) => {
    const last = t.messages[t.messages.length - 1];
    return last && (t.readUpTo[ME] ?? 0) < last.at && t.members.includes(ME);
  }).length;
  return {
    /* §AA4 · the rail said 11, the page said 24 and the hero said 17, because
       three files each had their own idea of what "my work" is. One definition
       now: everything you hold that has not finished. */
    work: BRICKS.filter((b) => b.holder === ME && !["settled", "returned", "expired"].includes(b.state)).length,
    inbox: unread + REQUESTS.filter((r) => r.state === "open").length,
  };
}

export function Shell({
  children, title, sub, wide, flush, hue,
}: {
  children: React.ReactNode; title?: string; sub?: string; wide?: boolean; flush?: boolean;
  hue?: { solid: string; room: string; deep: string };
}) {
  const c = counts();
  const me = MEMBER_BY_HANDLE[ME];
  return (
    <div style={{ minHeight: "100dvh", display: "grid", gridTemplateColumns: "var(--rail) minmax(0,1fr)" }} className="shell">
      {/* ⛔ ROUND NINE, SHARED CHROME · THE CREDITS CONTROL THAT HIDES.
          His first worked example, and it reproduces exactly. The rail is
          `height: 100dvh` with `overflow: visible`, so once its contents exceed
          the viewport the bottom cluster — the credits meter, your own avatar,
          and the way out — simply falls below the fold with no way to reach it.
          MEASURED at 1440: the rail's content is 750px tall, so at a 640px
          viewport the credits meter sits at y=750 and is unreachable. A laptop
          with browser chrome is routinely under 700px, so this was not an edge
          case; it was most sessions.

          It scrolls itself now. `justify-content` only pushes the bottom
          cluster down when there IS room; `overscroll-behavior: contain` is
          required by `walk` rule 3 so a trackpad flick inside the rail does not
          chain to the page behind it. Nothing inside the rail is `position:
          sticky`, so making the rail a scroll container traps no sticky —
          `walk` rule 1 checked. */}
      <aside className="rail noscroll" style={{
        background: "var(--color-surface)", position: "sticky", top: 0, height: "100dvh",
        display: "flex", flexDirection: "column", justifyContent: "space-between",
        overflowY: "auto", overscrollBehavior: "contain",
      }}>
        <div>
          <Link href="/" style={{ display: "grid", placeItems: "center", height: "var(--topbar)" }} aria-label="Pantara home">
            <MarkLoop />
          </Link>
          <Nav counts={c} index={findIndex()} />
        </div>
        <div style={{ display: "grid", justifyItems: "center", gap: 2, padding: "12px 6px 14px" }}>
          {/* §X1 · what you have left, bottom left, on every screen */}
          <CreditMeter c={creditsOf()} />
          <Link href={`/record/${ME}`} style={{ display: "grid", justifyItems: "center", gap: 5, padding: "6px 4px" }} title={me.name}>
            <Avatar handle={ME} size={30} />
            <span style={{ fontSize: 10, fontWeight: 600, color: "var(--color-ink-2)" }}>You</span>
          </Link>
          {/* G2 · the way out, which is also the only way to the front face. */}
          <Link href="/welcome" title="Log out" className="rail-item"
            style={{ display: "grid", justifyItems: "center", gap: 4, padding: "8px 4px 6px", borderRadius: "var(--r-sm)", color: "var(--color-ink-2)", width: "100%" }}>
            <svg width="19" height="19" viewBox="0 0 20 20" aria-hidden style={{ display: "block" }}>
              <path d="M12.4 14.4v1.4a1.8 1.8 0 01-1.8 1.8H4.8A1.8 1.8 0 013 15.8V4.2a1.8 1.8 0 011.8-1.8h5.8a1.8 1.8 0 011.8 1.8v1.4"
                fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M8.6 10h8.4M17 10l-2.6-2.6M17 10l-2.6 2.6"
                fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: 9.5, fontWeight: 600 }}>Log out</span>
          </Link>
        </div>
      </aside>

      <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
        <header className="topbar" style={{
          height: "var(--topbar)", background: "var(--color-paper)",
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
          padding: "0 clamp(14px, 2.4vw, 28px)", position: "sticky", top: 0, zIndex: 40,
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
                <span className="hide-sm" style={{ fontSize: 12.5, color: "var(--color-ink-2)", whiteSpace: "nowrap" }}>You are in</span>
                <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.025em", whiteSpace: "nowrap" }}>{title}</span>
              </span>
            )}
            {sub && <span className="hide-sm" style={{ fontSize: 13, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>}
          </div>
          <Link href="/analyst" className="hide-sm"
            style={{
              display: "inline-flex", alignItems: "center", gap: 9, height: 38, padding: "0 16px 0 14px",
              borderRadius: "var(--r-pill)", background: "var(--color-surface)", color: "var(--color-ink-2)", fontSize: 13.5,
            }}>
            <span style={{ color: SURFACE_HUE.analyst.solid }}><Icon name="analyst" size={16} /></span>
            Ask Pantara anything
            <kbd className="fig" style={{ fontSize: 10.5, padding: "2px 5px", borderRadius: 5, background: "var(--color-sunk)", color: "var(--color-ink-3)" }}>⌘K</kbd>
          </Link>
        </header>
        <main style={{
          flex: 1, minWidth: 0,
          padding: flush ? 0 : "6px clamp(14px, 2.4vw, 28px) 80px",
          maxWidth: wide ? undefined : 1280, width: "100%",
        }}>
          <PageIn>{children}</PageIn>
        </main>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .shell { grid-template-columns: minmax(0,1fr) !important; }
          .rail { display: none !important; }
        }
        @media (max-width: 700px) { .hide-sm { display: none !important; } }
      `}</style>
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

export function Wordmark({ size = 17 }: { size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
      <Mark size={24} />
      <span className="display" style={{ fontSize: size, letterSpacing: "-0.045em" }}>Pantara</span>
    </span>
  );
}
