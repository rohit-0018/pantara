"use client";

/* ─── ROUND 30 · M2 · THE LAYOUT ITSELF FAILED ──────────────────────────────

   ⛔ **THIS REPLACES THE ROOT LAYOUT, SO IT CARRIES ITS OWN `<html>` AND
   `<body>`** — *React has nothing above it left to render into.*

   > # ⛔ **AND IT IMPORTS NOTHING, WHICH IS THE WHOLE POINT.**
   > *A boundary that reaches for a component, a font or a stylesheet is a
   > boundary that can throw while reporting that something threw — and there is
   > nothing beneath it to catch that.* **Every value here is a literal.**

   ⚑ **THE ROW CORRECTED THE DESK ON THIS AND THE CORRECTION IS WORTH KEEPING:**
   *the root layout's three hydrates are each wrapped by `lib/db/overlay.ts:53-61`,
   which swallows every rejection and lets the generated record stand, and
   `Shell.tsx` renders `FellBack` to say so.* **So a DATABASE failure does not
   take the site down, and this is not for that.** *It is for anything that
   genuinely throws above every page — and it is driven against a deliberate
   throw, never against a database failure.*                                 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#fbf9f7", color: "#1b1420",
        font: "400 15px/1.55 ui-sans-serif, system-ui, sans-serif" }}>
        <div style={{ maxWidth: 560, margin: "0 auto", padding: "88px 24px" }}>
          {/* the mark, drawn rather than imported — see the header */}
          <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden style={{ display: "block", marginBottom: 26 }}>
            <rect width="32" height="32" rx="10" fill="#c93b1c" />
            <rect x="7" y="7" width="8.5" height="8.5" rx="2.6" fill="#ff4d2e" />
            <rect x="16.5" y="16.5" width="8.5" height="8.5" rx="2.6" fill="#1f8a5a" />
            <rect x="16.5" y="7" width="8.5" height="8.5" rx="2.6" fill="#fff" opacity="0.24" />
            <rect x="7" y="16.5" width="8.5" height="8.5" rx="2.6" fill="#fff" opacity="0.24" />
          </svg>
          <p style={{ margin: "0 0 10px", fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#6b6570" }}>
            Pantara did not load
          </p>
          <h1 style={{ margin: "0 0 14px", fontSize: 32, fontWeight: 650, letterSpacing: "-0.03em", lineHeight: 1.1 }}>
            Something above every page failed
          </h1>
          <p style={{ margin: "0 0 26px", color: "#46404b" }}>
            This is ours, not yours. Your account, your work and everything already agreed are untouched —
            nothing here writes to the record.
          </p>
          <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" onClick={() => reset()}
              style={{ font: "inherit", fontWeight: 650, fontSize: 13, padding: "10px 20px", borderRadius: 9999,
                background: "#1b1420", color: "#fbf9f7", border: 0, cursor: "pointer" }}>
              Try again
            </button>
            <a href="/welcome" style={{ fontSize: 13, fontWeight: 650, color: "#1b1420", textDecoration: "underline", textUnderlineOffset: 3 }}>
              Go to the front page
            </a>
          </div>
          {error.digest && (
            <p style={{ marginTop: 30, fontSize: 11.5, color: "#6b6570" }}>
              If you tell us about this, quote{" "}
              <b style={{ font: "600 11.5px ui-monospace, SFMono-Regular, monospace" }}>{error.digest}</b>.
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
