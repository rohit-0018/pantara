// The site's own preview image for shared links (SPEC §Signed out · U2, P5-7): every page without one of its own (welcome, market,
// directory, help, terms) shows this. /opengraph-image is in PUBLIC_ROUTES and answered 404 until this file existed.
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Pantara: work confirmed by both sides";

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#160c27", color: "#fdfbff", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: "#c6bdd6" }}><div style={{ width: 44, height: 44, borderRadius: 12, background: "#ff4d2e", color: "#1b1420", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>P</div><div>Pantara</div></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}><div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>Meet Pantara</div><div style={{ fontSize: 36, color: "#c6bdd6" }}>Ask anyone for anything. Do anything for anyone.</div></div>
      <div style={{ fontSize: 30, color: "#c6bdd6" }}>Everyone sees how it went, because both sides have to say so.</div>
    </div>,
    { ...size },
  );
}
