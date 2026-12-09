"use client";
// The root layout itself failed. A database outage no longer lands here: the layout catches it and says so (ui/DbDown.tsx).
// Plain HTML on purpose: nothing from the app can be trusted to render. The crash is recorded as a fault, as error.tsx does, so the
// PT- code shown here is the one /ops/faults holds (P5-9); when even that fails, the digest is shown and carried to the ticket so ops
// can find it in the server log. The mark is drawn here by hand in the brand's literal colours (no stylesheet, no tokens): its green
// square knocked out of its slot, as on the error page (Kirill 2026-12-08), tipping out once unless motion is reduced.
import { useEffect, useState } from "react";
import { reportFault } from "./_actions/faults";

const KNOCK = "@keyframes ge-knock{0%,25%{transform:none}100%{transform:translate(5px,6px) rotate(24deg)}}.ge-knock{transform-box:fill-box;transform-origin:center;transform:translate(5px,6px) rotate(24deg);animation:ge-knock 520ms cubic-bezier(.34,1.4,.64,1) 200ms backwards}@media (prefers-reduced-motion:reduce){.ge-knock{animation:none}}";

function LostMark() {
  return (
    <svg width="64" height="64" viewBox="-3 -3 32 32" aria-hidden style={{ display: "block", overflow: "visible" }}>
      <rect x="0" y="0" width="10" height="10" rx="3" fill="#ff4d2e" />
      <rect x="12" y="0" width="10" height="10" rx="3" fill="#1b1420" fillOpacity="0.16" />
      <rect x="0" y="12" width="10" height="10" rx="3" fill="#1b1420" fillOpacity="0.16" />
      <rect x="12" y="12" width="10" height="10" rx="3" fill="none" stroke="#b8b1bd" strokeWidth="1.4" />
      <rect className="ge-knock" x="12" y="12" width="10" height="10" rx="3" fill="#12b76a" />
    </svg>
  );
}

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    reportFault(error.message, error.stack ?? null, error.digest ?? null, window.location.pathname).then((c) => setCode(c || null)).catch(() => setCode(null));
  }, [error]);
  const shown = code ?? error.digest ?? null;
  const help = code ? `/help?fault=${code}` : error.digest ? `/help?digest=${encodeURIComponent(error.digest)}` : "/help";
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#fbf9f7", color: "#1b1420", margin: 0, padding: "48px 16px" }}>
        <style>{KNOCK}</style>
        <main style={{ maxWidth: 560, margin: "0 auto", background: "#fff", borderRadius: 22, padding: 28, boxShadow: "inset 0 0 0 1px #e8e2e6" }}>
          <LostMark />
          <h1 style={{ fontSize: 28, margin: "20px 0 0", letterSpacing: "-0.02em" }}>Pantara could not load this page</h1>
          <p style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "16px 0 0" }}>
            <span style={{ borderRadius: 999, background: "#f2eeea", padding: "4px 12px", fontSize: 12.5, fontWeight: 600 }}>Nothing was written</span>
            <span style={{ borderRadius: 999, background: "#f2eeea", padding: "4px 12px", fontSize: 12.5, fontWeight: 600 }}>Code <span style={{ fontFamily: "ui-monospace, monospace" }}>{shown ?? "none"}</span></span>
          </p>
          <p style={{ margin: "24px 0 0" }}><button onClick={reset} style={{ borderRadius: 999, padding: "10px 20px", border: 0, background: "#ff4d2e", color: "#1b1420", fontWeight: 600, cursor: "pointer" }}>Try again</button> <a href={help} style={{ marginLeft: 12, color: "#1b1420" }}>Tell support</a></p>
        </main>
      </body>
    </html>
  );
}
