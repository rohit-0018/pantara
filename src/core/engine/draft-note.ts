// What a piece Pantara AI made is, and is not, in one line under it (client feedback 2026-11-29: an HTML preview is not a live site and an
// AI-drawn logo is rarely a finished brand; say so, and say what turns it into the real thing).
export type PieceForm = "text" | "visual" | "picture" | "site";

const NOTE: Record<PieceForm, string> = {
  site: "A preview, not a live site: no domain, hosting, forms or payments yet. A developer job puts it live from this. On Operator and House, a coded version with live motion can be built in the Studio's code workspace.",
  visual: "A first draft of the brand: a designer job turns it into a finished logo and kit.",
  picture: "A picture Pantara AI made: check it before you publish it.",
  text: "A draft by Pantara AI: check the facts and figures before you rely on it.",
};

export const draftNote = (form: string): string | null => (form in NOTE ? NOTE[form as PieceForm] : null);
