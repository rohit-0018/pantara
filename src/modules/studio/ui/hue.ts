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

/** The plan's source line in words. New plans store the trade's title ("…", picked by name); a plan cut before that stored the slug with
 *  match-term counts ("audit-and-ship · 7 of 14 terms"), so the counts and the "picked" tag are dropped and the slug is read as words. */
export const fromLine = (label: string | null) => {
  // a model cut stored "<title> · claude-…" before 26 C-22: the model's id is not the member's business
  const l = (label ?? "").replace(/ · \d+ of \d+ terms/, "").replace(/ · picked as written up$/, ", picked by name").replace(/ · claude-[a-z0-9.-]+$/i, "").replace(/^claude-[a-z0-9.-]+$/i, "a plan written for this sentence");
  return l.startsWith("\"") ? l : l.replace(/^([a-z0-9]+(?:-[a-z0-9]+)+)\b/, (slug) => `"${slug.replace(/-/g, " ")}"`);
};
