"use client";
import * as React from "react";

/* M1 · ANIMATED PROFILE PICTURES, EQUIPPED WITH A TIER.
   Not a different picture — the same person, in a frame that moves. A frame is
   cosmetic and says nothing about the record, which is exactly why it is safe to
   sell: nothing here can be mistaken for standing.

   Each frame is drawn in CSS so it costs nothing to ship, survives having no
   JavaScript, and holds still for anybody who asks for less motion. */

export type FrameId = "none" | "halo" | "orbit" | "pulse" | "prism" | "crown";

export const FRAMES: { id: FrameId; name: string; tier: "standard" | "operator" | "house"; blurb: string }[] = [
  { id: "none", name: "No frame", tier: "standard", blurb: "The mark on its own." },
  { id: "halo", name: "Halo", tier: "operator", blurb: "A soft ring that breathes." },
  { id: "orbit", name: "Orbit", tier: "operator", blurb: "One point travelling the edge." },
  { id: "pulse", name: "Pulse", tier: "operator", blurb: "A ring that leaves, every few seconds." },
  { id: "prism", name: "Prism", tier: "house", blurb: "A turning gradient edge." },
  { id: "crown", name: "Crown", tier: "house", blurb: "The prism, and a mark above it." },
];

const KEY = "pantara.frame.v1";

export function readFrame(handle: string): FrameId {
  if (typeof window === "undefined") return "none";
  try { return (JSON.parse(localStorage.getItem(KEY) || "{}")[handle] as FrameId) ?? "none"; } catch { return "none"; }
}
export function writeFrame(handle: string, f: FrameId) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (f === "none") delete all[handle]; else all[handle] = f;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* private window */ }
  window.dispatchEvent(new CustomEvent("pantara:frame", { detail: handle }));
}

/** Wraps a mark in its equipped frame. Renders nothing extra when there is none. */
export function Framed({
  frame, size, children,
}: { frame: FrameId; size: number; children: React.ReactNode }) {
  if (frame === "none") return <>{children}</>;
  const pad = Math.max(3, Math.round(size * 0.1));
  return (
    <span className={`fr fr-${frame}`} style={{
      display: "grid", placeItems: "center", position: "relative",
      width: size + pad * 2, height: size + pad * 2, borderRadius: Math.round((size + pad * 2) * 0.32),
      ["--fr-size" as string]: `${size + pad * 2}px`,
      flex: "0 0 auto",
    }}>
      <span style={{ display: "grid", placeItems: "center", position: "relative", zIndex: 1 }}>{children}</span>
    </span>
  );
}
