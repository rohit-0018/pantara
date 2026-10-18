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
const MODEL_ID = /^(claude|anthropic|gpt|gemini|llama|mistral|fable|opus|sonnet|haiku)([-.][a-z0-9.]+)+$/i;
export const fromLine = (label: string | null) => {
  // a model's id is the system's business, never a member's: "… · claude-fable-5-1" is dropped, and a label that was only the id reads as words (26 V-15, C-22)
  const kept = (label ?? "").split(" · ").filter((seg) => !MODEL_ID.test(seg.trim())).join(" · ");
  const l = (kept === "" && label ? "a plan written for this sentence" : kept).replace(/ · \d+ of \d+ terms/, "").replace(/ · picked as written up$/, ", picked by name");
  return l.startsWith("\"") ? l : l.replace(/^([a-z0-9]+(?:-[a-z0-9]+)+)\b/, (slug) => `"${slug.replace(/-/g, " ")}"`);
};
