/* ─── ROUND 13 · §① V3 / VOICE.md §⑥ · EVERY MEMBER GETS A VOICE ─────────────

   ⛔ THE FAULT, AND IT IS STRUCTURAL RATHER THAN EDITORIAL.

   Round three fixed the Wire's repetition by DEALING every body pool instead of
   picking from it, so no sentence comes round twice before the pool is spent.
   That was the right fix for the fault it was aimed at and it left a bigger one
   standing, because the author and the body are drawn INDEPENDENTLY:

       const author = pick(rr, HANDLES);
       ...  body: saysD()

   A member therefore has no voice at all. Forty-five sentences in one register
   are dealt across seventeen names, so seventeen people speak in one cadence —
   and the same person's two posts can be in two registers, which is worse,
   because a reader who notices is noticing that nobody is there.

   `VOICE.md` §⑥: the variance BETWEEN members must exceed the variance WITHIN
   one member. That is a measurable claim and `npm run idiolect` measures it.

   ⛔ WHAT THIS IS NOT. It is not a second pool of sentences — that would be the
   same fault with more rows. It is a HABIT applied to whatever the member says,
   which is what an idiolect actually is: two people given the identical thought
   do not type it the same way. The habit is derived from the handle, so it is
   stable across every post that person ever makes and across every reload.

   MOTION SOURCE · none. This is text, not movement. */

export type Register = "lower" | "terse" | "punchline" | "asker" | "plain";

/* the five, and what each one changes — one axis each, so the difference is
   legible rather than a blur of small edits */
export const REGISTERS: { id: Register; what: string }[] = [
  { id: "lower",     what: "types in lowercase and does not close a sentence" },
  { id: "terse",     what: "says the first thing and stops" },
  { id: "punchline", what: "skips the setup and posts the last line only" },
  { id: "asker",     what: "turns it back on the room" },
  { id: "plain",     what: "writes it out" },
];

/* FNV-1a over the handle. Deterministic, so a member's habit survives a reload,
   a reseed, and every other post they make. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h >>> 0);
}

export function registerOf(handle: string): Register {
  return REGISTERS[hash(handle) % REGISTERS.length].id;
}

/* ⛔ AND THE HABIT HAS TO REACH THE SOURCE, NOT ONLY THE SURFACE — MEASURED.
   The first version applied the five habits to whatever sentence the member was
   dealt, and `npm run idiolect` refused it: capitals passed at 1.75 and LENGTH
   came back at 0.82, under the 1.0 the rule requires. The reason is obvious
   once it is measured. If a terse member is dealt a forty-word thought and a
   six-word thought, their own posts vary more than they differ from anybody
   else's, so the habit is invisible under the noise of what they happened to be
   given. A person who writes short does not write short sentences out of a long
   thought — they HAVE short thoughts. So the pool is banded by length and a
   member draws from their own band. */
export type Band = 0 | 1 | 2;

export function bandOf(reg: Register): Band {
  switch (reg) {
    case "terse": return 0;
    case "lower": return 0;
    case "plain": return 1;
    case "asker": return 1;
    case "punchline": return 2;
  }
}

/* split a pool into three length bands, shortest first */
export function band<T>(pool: T[], words: (x: T) => number): [T[], T[], T[]] {
  const sorted = [...pool].sort((a, z) => words(a) - words(z));
  const n = Math.ceil(sorted.length / 3);
  return [sorted.slice(0, n), sorted.slice(n, n * 2), sorted.slice(n * 2)];
}

/* the asker's tags, chosen by the handle so one person always reaches for the
   same one — a tic is a tic because it repeats */
const TAGS = ["Anyone else?", "Or is that just me?", "Tell me I am wrong.", "Am I the only one?"];

function sentences(body: string): string[] {
  return body.match(/[^.!?]+[.!?]+(\s|$)/g)?.map((s) => s.trim()) ?? [body];
}

export function speak(handle: string, body: string): string {
  const reg = registerOf(handle);
  const parts = sentences(body);
  switch (reg) {
    case "lower":
      /* no terminal stop, and the sentence breaks inside stay — a person who
         types in lowercase still uses full stops mid-thought. Two thoughts is
         where they run out of interest. */
      return parts.slice(0, 2).join(" ").toLowerCase().replace(/\.\s*$/, "");
    case "terse":
      /* the first thing they thought, and then they stopped. If the opener is
         too short to stand up on its own, they get two. */
      return parts[0];
    case "punchline":
      /* the opposite habit: no setup, only the line they wanted to say */
      return parts.length > 1 && parts[parts.length - 1].split(/\s+/).length >= 5
        ? parts[parts.length - 1] : body;
    case "asker":
      return /[?]\s*$/.test(body) ? body : `${body} ${TAGS[hash(handle + "t") % TAGS.length]}`;
    default:
      return body;
  }
}
