// How plain an answer reads (design/34 cycle 4): the Flesch reading ease of its words (100 is very easy, 60 to 70 plain English, under 30
// hard) and its average sentence length, with code, links, markdown marks and figures left out. Pure; scored by the live evals.
const syllables = (w: string) => {
  const x = w.toLowerCase().replace(/[^a-z]/g, "");
  if (!x) return 0;
  if (x.length <= 3) return 1;
  const groups = x.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
};

/** The answer's words as prose: no code, no links, no markdown marks, list items as sentences. */
export function prose(text: string): string {
  return text.replace(/```[\s\S]*?```/g, " ").replace(/`[^`]*`/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/https?:\/\/\S+/g, " ")
    .replace(/^\s*\|.*\|\s*$/gm, " ").replace(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/gm, "$1.").replace(/[*_#>]/g, " ").replace(/\s+/g, " ").trim();
}

export function readability(text: string): { ease: number; wordsPerSentence: number; words: number } {
  const p = prose(text);
  const sentences = p.split(/(?<=[.!?:])\s+/).filter((s) => /[a-z]{2}/i.test(s));
  const words = p.split(/\s+/).filter((w) => /[a-z]/i.test(w));
  if (!words.length || !sentences.length) return { ease: 100, wordsPerSentence: 0, words: 0 };
  const wps = words.length / sentences.length;
  const spw = words.reduce((n, w) => n + syllables(w), 0) / words.length;
  return { ease: Math.round(206.835 - 1.015 * wps - 84.6 * spw), wordsPerSentence: Math.round(wps * 10) / 10, words: words.length };
}
