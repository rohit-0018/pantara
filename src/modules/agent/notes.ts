// Business memory beyond the four founder facts (Checklist 51): preferences, rules and brand, taken from what the owner typed by rule,
// never by the model's reading of it (the founder facts' lesson, Checklist 26). Each note keeps the sentence it came from. Pure.
export type NoteKind = "fact" | "preference" | "rule" | "brand";
export type Note = { kind: NoteKind; body: string; said: string };

const RULE = /\b(never|don'?t|do not|always|only)\b[^.!?]{0,60}\b(spend|post|hire|pay|buy|sign|publish|send|use|go over|exceed|order)\b|\b(ask me|check with me|run it by me)\b[^.!?]{0,40}\b(before|first)\b|\b(no more than|up to|under|at most|max(?:imum)?)\s+[£$€₹]\s?\d/i;
const PREFERENCE = /\b(i|we)\s+(prefer|like|love|want|would rather|'d rather|hate|dislike|don'?t like|don'?t want)\b/i;
const BRAND = /\b(our|my|the)\s+(brand|colou?rs?|palette|font|typeface|tone|voice|logo|style)\b|\b(colou?rs?|tone|voice)\s+(is|are|should be)\b/i;
const NOT_NOTE = /\?\s*$/; // a question is not something said about the business

const sentences = (text: string) => text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
const tidy = (s: string) => s.replace(/\s+/g, " ").replace(/[,;:]+$/, "").trim();

/** The notes in one message: each sentence is at most one note, rule before brand before preference. */
export function notesOf(text: string): Note[] {
  const out: Note[] = [];
  for (const s of sentences(text.slice(0, 4000))) {
    if (NOT_NOTE.test(s) || s.length < 8 || s.length > 280) continue;
    const said = tidy(s);
    const kind: NoteKind | null = RULE.test(s) ? "rule" : BRAND.test(s) ? "brand" : PREFERENCE.test(s) ? "preference" : null;
    if (kind) out.push({ kind, body: said.replace(/^(?:also|and|oh,?|ok,?|okay,?)\s+/i, "").replace(/^./, (c) => c.toUpperCase()).slice(0, 300), said: said.slice(0, 300) });
  }
  return out.slice(0, 5);
}

export const NOTE_LABEL: Record<NoteKind, string> = { fact: "Fact", preference: "Preference", rule: "Rule", brand: "Brand" };
