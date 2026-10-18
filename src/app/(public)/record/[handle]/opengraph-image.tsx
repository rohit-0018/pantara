// The record's preview image for shared links (SPEC §Signed out · 5, U2): name, trade, confirmed deliveries, drawn at request time from the public view.
import { ImageResponse } from "next/og";
import { recordFor } from "@/modules/records/queries";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const r = /^[a-z0-9][a-z0-9-]{0,38}$/i.test(handle) ? await recordFor(handle.toLowerCase(), null, null) : null;
  const name = r ? `${r.company.name}${r.company.demo ? " (demo)" : ""}` : "Pantara"; // a demonstration company says so wherever it is shown (24 E-16)
  const line = r ? [r.company.trade, r.company.location].filter(Boolean).join(" · ") : "Work, confirmed by both sides.";
  const delivered = r ? r.deliveriesTotal : 0;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#160c27", color: "#fdfbff", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: "#c6bdd6" }}><div style={{ width: 44, height: 44, borderRadius: 12, background: "#ff4d2e", color: "#1b1420", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>P</div><div>Pantara record</div></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}><div style={{ fontSize: 84, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>{name}</div><div style={{ fontSize: 34, color: "#c6bdd6" }}>{line}</div></div>
      <div style={{ fontSize: 30, color: "#c6bdd6" }}>{`${delivered} confirmed ${delivered === 1 ? "delivery" : "deliveries"}, counter-signed by the other side`}</div>
    </div>,
    { ...size },
  );
}
