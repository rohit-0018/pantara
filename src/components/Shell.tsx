import * as React from "react";
import Link from "next/link";
import { Nav } from "./Nav";
import { Micro, MemberName } from "./prim";
import { ME, BRICKS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { THREADS, REQUESTS, CALLS } from "@/lib/content";
import { NOW } from "@/lib/taxonomy";
import { dateLong } from "@/lib/fmt";
import { MobileNav } from "./MobileNav";

function counts(): Record<string, number> {
  const unread = THREADS.filter((t) => {
    const last = t.messages[t.messages.length - 1];
    return last && (t.readUpTo[ME] ?? 0) < last.at && t.members.includes(ME);
  }).length;
  return {
    work: BRICKS.filter((b) => b.holder === ME && ["held", "delivered", "disputed"].includes(b.state)).length,
    inbox: unread + REQUESTS.filter((r) => r.state === "open").length,
    market: BRICKS.filter((b) => b.state === "open").length,
    workroom: CALLS.filter((c) => c.state === "accepted" && c.start > NOW && (c.requester === ME || c.recipient === ME)).length,
  };
}

export function Shell({
  children, title, sub, wide, flush,
}: { children: React.ReactNode; title?: string; sub?: string; wide?: boolean; flush?: boolean }) {
  const c = counts();
  return (
    <div style={{ minHeight: "100dvh", display: "grid", gridTemplateColumns: "var(--rail) minmax(0,1fr)" }} className="shell">
      <aside
        className="rail"
        style={{
          borderRight: "1px solid var(--color-rule)", background: "var(--color-panel)",
          position: "sticky", top: 0, height: "100dvh", overflowY: "auto",
          display: "flex", flexDirection: "column",
        }}
      >
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 9, height: "var(--topbar)", padding: "0 12px", borderBottom: "1px solid var(--color-rule)", flex: "0 0 auto" }}>
          <Wordmark />
        </Link>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
          <Nav counts={c} />
        </div>
        <div style={{ borderTop: "1px solid var(--color-rule)", padding: "8px 12px", flex: "0 0 auto", display: "grid", gap: 4 }}>
          <MemberName handle={ME} size={12.5} squareSize={16} />
          <Micro style={{ color: "var(--color-ink-4)" }}>
            {MEMBER_BY_HANDLE[ME].tier === "standard" ? "Standard" : "Operator"} · signed in
          </Micro>
        </div>
      </aside>

      <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
        <header
          className="topbar"
          style={{
            height: "var(--topbar)", borderBottom: "1px solid var(--color-rule)",
            background: "var(--color-panel)", display: "flex", alignItems: "center",
            justifyContent: "space-between", gap: 16, padding: "0 16px",
            position: "sticky", top: 0, zIndex: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, minWidth: 0 }}>
            <MobileNav />
            {title && <span style={{ fontSize: 13.5, fontWeight: 560, whiteSpace: "nowrap" }}>{title}</span>}
            {sub && <span style={{ fontSize: 12, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, flex: "0 0 auto" }}>
            <Micro style={{ color: "var(--color-ink-4)" }} className="hide-sm">
              Record as at <span className="fig" style={{ letterSpacing: 0 }}>{dateLong(NOW)}</span>
            </Micro>
          </div>
        </header>
        <main style={{ flex: 1, minWidth: 0, padding: flush ? 0 : "20px 16px 64px", maxWidth: wide ? undefined : 1320, width: "100%" }}>
          {children}
        </main>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .shell { grid-template-columns: minmax(0,1fr) !important; }
          .rail { display: none !important; }
        }
        @media (max-width: 620px) { .hide-sm { display: none !important; } }
      `}</style>
    </div>
  );
}

export function Wordmark({ size = 15 }: { size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
      <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden style={{ display: "block" }}>
        <rect width="15" height="15" fill="var(--color-ink)" />
        <rect x="3" y="3" width="4" height="4" fill="var(--color-panel)" />
        <rect x="8" y="8" width="4" height="4" fill="var(--color-seal)" />
      </svg>
      <span style={{ fontSize: size, fontWeight: 560, letterSpacing: "-0.03em" }}>Pantara</span>
    </span>
  );
}
