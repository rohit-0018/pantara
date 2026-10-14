/* ⛔ THE FRAME TABLE LIVES IN A PLAIN DATA MODULE, NOT IN THE CLIENT COMPONENT.

   It used to sit at the top of `components/Frame.tsx`, which carries
   `"use client"` — so a server component importing `FRAMES` from there received
   a client reference proxy rather than the array, and `FRAMES.find` was not a
   function. The route returned 500 the moment `/premium` tried to read it.

   Data that both sides need is data, and it belongs where both sides can read
   it. `Frame.tsx` re-exports these so nothing that already imports from there
   has to change. */

export type FrameId = "none" | "halo" | "orbit" | "pulse" | "prism" | "crown";

export const FRAMES: { id: FrameId; name: string; tier: "standard" | "operator" | "house"; blurb: string }[] = [
  { id: "none", name: "No frame", tier: "standard", blurb: "The mark on its own." },
  { id: "halo", name: "Halo", tier: "operator", blurb: "A soft ring that breathes." },
  { id: "orbit", name: "Orbit", tier: "operator", blurb: "One point travelling the edge." },
  { id: "pulse", name: "Pulse", tier: "operator", blurb: "A ring that leaves, every few seconds." },
  { id: "prism", name: "Prism", tier: "house", blurb: "A turning gradient edge." },
  { id: "crown", name: "Crown", tier: "house", blurb: "The prism, and a mark above it." },
];
