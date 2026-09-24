/* ─── ROUND 32 · P5 · WHAT A FORWARDED PANTARA LINK LOOKS LIKE ──────────────

   ⛔ **THERE WAS NO PREVIEW IMAGE ANYWHERE IN THE ROUTE TREE.** *Driven:
   `openGraph` and `twitter:` appeared zero times in `src/`, and the only image
   asset was `src/app/icon.svg`.* **His ruling rests on a forwardable invite
   link; a link that previews as one word is a link nobody opens.**

   ⚑ **IT IS DRAWN, NOT UPLOADED, AND IT TAKES THE PRODUCT'S OWN PALETTE.**
   *`src/lib/palette.ts` is the settled twelve — the same hues the front door's
   treemap is composed from — so the preview is the product's signature rather
   than a picture of it.* ⛔ *`CLAUDE.md` §④: take structure from a reference,
   take palette and type from Pantara. The composition here is the door's own:
   the word, the line under it, and the field colours beneath.*

   ⚑ **NO FONT FILE IS LOADED.** *`ImageResponse` renders at request time and a
   missing font is a 500 on a URL a chat client fetches unattended; the system
   stack is the fallback the layout already declares underneath Archivo.*   */
import { ImageResponse } from "next/og";
import { DOMAIN_HUE } from "@/lib/palette";

export const alt = "Pantara — ask anyone for anything, do anything for anyone";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const hues = Object.values(DOMAIN_HUE).map((h) => h.solid);
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column",
        justifyContent: "space-between", background: "#fbf9f7", color: "#1b1420",
        padding: "72px 80px",
      }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 30, letterSpacing: "0.14em", textTransform: "uppercase", color: "#6b6570" }}>
            Pantara
          </div>
          <div style={{ fontSize: 108, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1 }}>
            Ask anyone for anything.
          </div>
          <div style={{ fontSize: 40, color: "#4a444f", maxWidth: 900, lineHeight: 1.25 }}>
            Do anything for anyone. Everyone sees how it went.
          </div>
        </div>
        {/* the twelve fields, in the order the palette declares them */}
        <div style={{ display: "flex", width: "100%", height: 26, borderRadius: 13, overflow: "hidden" }}>
          {hues.map((c) => <div key={c} style={{ flex: 1, background: c }} />)}
        </div>
      </div>
    ),
    size,
  );
}
