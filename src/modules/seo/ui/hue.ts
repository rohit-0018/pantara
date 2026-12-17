// SEO & GEO wears the teal of the field palette (the prototype's Jade); a scan's state speaks the eight-state palette's meanings.
import type { Hue } from "@/ui/proto";

export const SEO_HUE: Hue = { solid: "var(--color-d-in)", room: "var(--color-d-in-room)", deep: "var(--color-d-in-deep)" };
const tok = (k: string): Hue => ({ solid: `var(--color-${k})`, room: `var(--color-${k}-room)`, deep: `var(--color-${k}-deep)` });
export const SCAN_HUE: Record<string, Hue> = { queued: tok("mute"), running: tok("open"), done: tok("verified"), failed: tok("disputed"), unread: tok("mute") };
export const scanHue = (state: string): Hue => SCAN_HUE[state] ?? SCAN_HUE.queued!;
