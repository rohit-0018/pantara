"use client";
import * as React from "react";
import { useRouter } from "next/navigation";

/* ⛔ ROUND THREE R3-16 · NO KEYBOARD ROUTE OF ANY KIND, ON THE SURFACE A
   MEMBER OPENS EVERY WORKING DAY. Measured: tab stops 1 to 11 are all shared
   chrome — rail, credits, You, Log out, Ask Pantara — so THE FIRST CONTROL
   BELONGING TO THIS TAB IS THE TWELFTH TAB STOP. `j` `k` `o` `d` `e` `/` `?`
   `g` all did nothing: URL unchanged, no dialog, body text length unchanged.

   A work list is the one surface in a product where somebody is going down a
   column making decisions, and it is the one that most deserves hands on the
   keys. `j` and `k` walk the list, `o` opens what is under the cursor, the
   number keys jump between bands and `?` says all of it.

   ⛔ NOTHING HERE GATES ANYTHING. Every card is reachable by tab, by pointer
   and by link with this component doing nothing at all; it adds a faster route
   over a page that is already complete. Keys are ignored while a field has
   focus, so typing a recipient into Hand on does not scroll the list away.

   Source: Linear's list navigation as described in refero's Linear records —
   the cursor is an outline on the row rather than a focus ring on a control,
   because the row is the object and the controls inside it are not. */

const BANDS = ["", "overdue", "week", "later", "frozen", "owed", "rest"];

export function WorkKeys({ side }: { side: "held" | "issued" }) {
  const router = useRouter();
  const [at, setAt] = React.useState<number>(-1);
  const [help, setHelp] = React.useState(false);

  React.useEffect(() => {
    const cards = () => [...document.querySelectorAll<HTMLElement>("[data-job]")];

    const paint = (i: number) => {
      const xs = cards();
      xs.forEach((e, k) => {
        e.style.outline = k === i ? "2px solid var(--color-ink)" : "";
        e.style.outlineOffset = k === i ? "2px" : "";
      });
      xs[i]?.scrollIntoView({ block: "center", behavior: "smooth" });
    };

    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;

      const xs = cards();
      if (e.key === "j" || e.key === "ArrowDown") {
        if (!xs.length) return;
        e.preventDefault();
        setAt((i) => { const n = Math.min(xs.length - 1, i + 1); paint(n); return n; });
      } else if (e.key === "k" || e.key === "ArrowUp") {
        if (!xs.length) return;
        e.preventDefault();
        setAt((i) => { const n = Math.max(0, i - 1); paint(n); return n; });
      } else if (e.key === "o" || e.key === "Enter") {
        const href = xs[at]?.dataset.href;
        if (href) { e.preventDefault(); router.push(href); }
      } else if (e.key === "Escape") {
        setHelp(false); setAt(-1); paint(-1);
      } else if (e.key === "?") {
        e.preventDefault(); setHelp((v) => !v);
      } else if (e.key === "s") {
        e.preventDefault();
        router.push(side === "held" ? "/work?side=issued" : "/work");
      } else if (/^[1-7]$/.test(e.key)) {
        e.preventDefault();
        const b = BANDS[Number(e.key) - 1];
        const q = new URLSearchParams();
        if (side === "issued") q.set("side", "issued");
        if (b) q.set("band", b);
        const s = q.toString();
        router.push(s ? `/work?${s}` : "/work");
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, side, router]);

  return (
    <>
      <button type="button" onClick={() => setHelp((v) => !v)} aria-expanded={help}
        style={{
          display: "inline-flex", alignItems: "center", gap: 7, minHeight: 32, padding: "0 12px",
          borderRadius: "var(--r-xs)", background: "var(--color-surface)", fontSize: 12, fontWeight: 600,
          color: "var(--color-ink-2)",
        }}>
        <kbd className="fig" style={{ fontSize: 10.5, fontWeight: 700, padding: "1px 5px", borderRadius: 3, background: "var(--color-sunk)" }}>?</kbd>
        Keys
      </button>
      {help && (
        <div role="dialog" aria-label="Keyboard routes on My Work" style={{
          position: "fixed", right: 20, bottom: 20, zIndex: 80, width: "min(340px, calc(100vw - 40px))",
          background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: "16px 18px",
          boxShadow: "0 18px 50px rgba(27,20,32,.18)", display: "grid", gap: 9,
        }}>
          <span style={{ fontSize: 13.5, fontWeight: 700 }}>Hands on the keys</span>
          {[
            ["j / k", "down and up the list"],
            ["o", "open what the cursor is on"],
            ["1 – 7", "everything, overdue, this week, later, frozen, ticked-not-paid, the rest"],
            ["s", "swap sides — what you hold, what you issued"],
            ["esc", "drop the cursor"],
            ["?", "this"],
          ].map(([k, w]) => (
            <span key={k} style={{ display: "grid", gridTemplateColumns: "62px minmax(0,1fr)", gap: 10, alignItems: "baseline" }}>
              <kbd className="fig" style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 6px", borderRadius: 3, background: "var(--color-sunk)", textAlign: "center" }}>{k}</kbd>
              <span style={{ fontSize: 12, color: "var(--color-ink-2)", lineHeight: 1.4 }}>{w}</span>
            </span>
          ))}
          <button type="button" onClick={() => setHelp(false)} style={{ justifySelf: "start", fontSize: 12, color: "var(--color-ink-3)", minHeight: 32 }}>Close</button>
        </div>
      )}
    </>
  );
}
