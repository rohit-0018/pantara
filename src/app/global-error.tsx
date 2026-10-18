"use client";
// The root layout itself failed. A database outage no longer lands here: the layout catches it and says so (ui/DbDown.tsx).
// Plain HTML on purpose: nothing from the app can be trusted to render. The crash is recorded as a fault, as error.tsx does, so the
// PT- code shown here is the one /ops/faults holds (P5-9); when even that fails, the digest is shown and carried to the ticket so ops
// can find it in the server log.
import { useEffect, useState } from "react";
import { reportFault } from "./_actions/faults";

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
        <main style={{ maxWidth: 560, margin: "0 auto" }}>
          <h1 style={{ fontSize: 28, margin: 0 }}>Pantara could not load this page</h1>
          <p style={{ lineHeight: 1.5 }}>Something failed before the page could be drawn. Nothing you did was lost; nothing was written. Try again, and if it keeps happening tell support and quote this code.</p>
          <p style={{ fontFamily: "ui-monospace, monospace", fontSize: 14 }}>{shown ?? "no code"}</p>
          <p><button onClick={reset} style={{ borderRadius: 999, padding: "10px 20px", border: 0, background: "#ff4d2e", color: "#1b1420", fontWeight: 600, cursor: "pointer" }}>Try again</button> <a href={help} style={{ marginLeft: 12, color: "#1b1420" }}>Tell support and quote the code above</a></p>
        </main>
      </body>
    </html>
  );
}
