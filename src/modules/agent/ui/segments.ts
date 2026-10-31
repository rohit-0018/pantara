import { mergeDictation } from "./dictation";

export const rms = (bytes: ArrayLike<number>): number => {
  let sum = 0;
  for (let i = 0; i < bytes.length; i++) { const v = (bytes[i]! - 128) / 128; sum += v * v; }
  return bytes.length ? Math.sqrt(sum / bytes.length) : 0;
};

export type Cut = { threshold?: number; silenceMs?: number; minSpeechMs?: number; maxMs?: number; heardMs?: number };

/** Feed it the level each tick; it says "cut" after a pause that follows enough speech, or at the longest a phrase may run. */
export function pauseDetector({ threshold = 0.02, silenceMs = 600, minSpeechMs = 1000, maxMs = 12_000, heardMs = 300 }: Cut = {}) {
  let start = -1, last = 0, speech = 0, quiet = 0;
  return {
    push(level: number, now: number): "cut" | null {
      if (start < 0) { start = last = now; }
      const dt = now - last; last = now;
      if (level >= threshold) { speech += dt; quiet = 0; } else quiet += dt;
      if (now - start >= maxMs || (speech >= minSpeechMs && quiet >= silenceMs)) return "cut";
      return null;
    },
    /** Whether the phrase so far held speech at all; a silent one is not worth sending. */
    get spoke() { return speech >= heardMs; },
    reset() { start = -1; speech = 0; quiet = 0; },
  };
}

/** The box's text from the phrases that have come back: in order, stopping at the first still to come. */
export function orderedText(base: string, parts: (string | undefined)[]): string {
  let out = base;
  for (const p of parts) { if (p === undefined) break; out = mergeDictation(out, p, ""); }
  return out;
}
