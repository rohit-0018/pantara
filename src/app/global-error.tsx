"use client";
// The page under the root layout failed (the layout itself reads the session, so a database fault lands here).
// Plain HTML on purpose: nothing from the app can be trusted to render. The fault is recorded by the server log.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#fbf9f7", color: "#1b1420", margin: 0, padding: "48px 16px" }}>
        <main style={{ maxWidth: 560, margin: "0 auto" }}>
          <h1 style={{ fontSize: 28, margin: 0 }}>Pantara could not load this page</h1>
          <p style={{ lineHeight: 1.5 }}>Something failed before the page could be drawn. Nothing you did was lost; nothing was written. Try again, and if it keeps happening tell support and quote this code.</p>
          <p style={{ fontFamily: "ui-monospace, monospace", fontSize: 14 }}>{error.digest ?? "no code"}</p>
          <p><button onClick={reset} style={{ borderRadius: 999, padding: "10px 20px", border: 0, background: "#ff4d2e", color: "#1b1420", fontWeight: 600, cursor: "pointer" }}>Try again</button> <a href={`/help?fault=${encodeURIComponent(error.digest ?? "")}`} style={{ marginLeft: 12, color: "#1b1420" }}>Tell support</a></p>
        </main>
      </body>
    </html>
  );
}
