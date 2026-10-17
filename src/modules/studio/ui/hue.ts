// The Studio's own colours. The room wears the warm gold of the field palette (the prototype's Make wore umber); a cut's state
// is said in the eight-state palette's meanings: a draft is not posted yet, a posted cut became work, a refusal stopped.
import type { Hue } from "@/ui/proto";

export const STUDIO_HUE: Hue = { solid: "var(--color-d-cp)", room: "var(--color-d-cp-room)", deep: "var(--color-d-cp-deep)" };
export const CUT_HUE: Record<string, Hue> = {
  draft: { solid: "var(--color-mute)", room: "var(--color-mute-room)", deep: "var(--color-mute-deep)" },
  posted: { solid: "var(--color-verified)", room: "var(--color-verified-room)", deep: "var(--color-verified-deep)" },
  refused: { solid: "var(--color-disputed)", room: "var(--color-disputed-room)", deep: "var(--color-disputed-deep)" },
};
export const cutHue = (state: string): Hue => CUT_HUE[state] ?? CUT_HUE.draft!;

/** The plan's source line in words: "audit-and-ship · 7 of 14 terms" says which written-up trade and how many of its match terms the sentence used. */
export const fromLine = (label: string | null) => (label ?? "").replace(/ · (\d+) of (\d+) terms/, " · the sentence used $1 of its $2 match terms");
