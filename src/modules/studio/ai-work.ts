import { allowed } from "@/core/authz";
import type { Actor } from "@/core/session";

// What a plan row needs for Pantara AI to make it (client call 2026-11-07, P12): read from the row as stored, shared by the act, the job and the page.
import { aiMode, aiKindOf, isCodeRow, namesPiece, rowFacts, isPhotoTitle, photoFirst } from "@/core/engine/cut";

export const AI_WORK_KIND = "ai_work";
/** The engine call is recorded under its own kind: the credits were spent by the act, so metered() must charge nothing again. */
export const AI_WORK_CALL = "ai_work.run";
/** No short cut-off (client checklist 2026-12-14, item 34: "no 3-minute cut-off; if the Studio suggested research, it finishes it"): a piece
 *  that researches reads pages across rounds (design/31 G6) for as long as it needs; this only stops a call that hangs. Its claim is kept fresh. */
export const AI_WORK_TIMEOUT_MS = 20 * 60_000;
/** A piece that fails tries again on its own this many times in all before the member sees an error (item 34.3). */
export const AI_WORK_TRIES = 3;
/** The wait before the next try, longer each time: a model that is busy for a moment gets the moment. */
export const AI_WORK_RETRY_MS = 15_000;
/** The queue's copy looks this soon: a run cut off (a deploy replaced the server mid-piece, 2026-11-28: a website sat at "About 3s left")
 *  is taken over within minutes, not a quarter of an hour. A live run's fresh claim sends the copy away to look again later. */
export const AI_WORK_BACKSTOP_MS = 2 * 60_000;
/** A live run refreshes its claim this often (the heartbeat). */
export const AI_WORK_BEAT_MS = 30_000;
/** A claim not refreshed for this long is a dead run, and is run again. */
export const AI_WORK_STALE_MS = 2 * 60_000;

export type AiRow = { seq: number; title: string; /** the full working title Pantara AI is briefed from, else title */ workTitle: string; scope: string | null; criteria: string[]; postedJobId: string | null; by: "market" | "ai"; ai: { kind: string | null; what: string | null; /** preview: beside a market build, run without switching the row */ mode: "full" | "preview" } | null };

/** One stored plan row, read loosely: `ai` and `by` are written by the cut and studio.setBy (design/19). */
export function aiRowOf(rows: unknown, seq: number): AiRow | null {
  if (!Array.isArray(rows)) return null;
  const r = rows.find((x): x is Record<string, unknown> => !!x && typeof x === "object" && (x as { seq?: unknown }).seq === seq);
  if (!r) return null;
  const ai = r.ai && typeof r.ai === "object" ? (r.ai as Record<string, unknown>) : null;
  const field = typeof r.fieldId === "string" ? r.fieldId : "";
  const also = rowFacts({ typeCode: typeof r.typeCode === "string" ? r.typeCode : null, ai, scope: typeof r.scope === "string" ? r.scope : null, workTitle: typeof r.workTitle === "string" ? r.workTitle : null });
  const code = isCodeRow(field, String(r.title ?? ""), also); // a code row cut before Pantara AI wrote code (client 2026-11-30) is code all the same
  // a stored card's `can: false` says no, whatever else it carries; a row stored with no card (cut or added under older rules) whose title
  // names a piece Pantara AI makes (posts, a logo, a website) is Pantara AI's to make when today's rules say so, and stays the market's until the member switches it (live 2026-12-12: "Launch-week social posts"
  // were added before #85 and could never be made)
  const can = ai ? ai.can !== false : code || (namesPiece(typeof r.workTitle === "string" && r.workTitle.trim().length >= 3 ? r.workTitle : String(r.title ?? "")) && aiMode(field, String(r.title ?? ""), also) === "full");
  const mode = aiMode(field, String(r.title ?? ""), also);
  return {
    seq, title: String(r.title ?? ""), workTitle: typeof r.workTitle === "string" && r.workTitle.trim().length >= 3 ? r.workTitle : String(r.title ?? ""), scope: typeof r.scope === "string" ? r.scope : null,
    criteria: Array.isArray(r.criteria) ? r.criteria.filter((c): c is string => typeof c === "string") : [],
    postedJobId: typeof r.postedJobId === "string" ? r.postedJobId : null,
    by: r.by === "ai" ? "ai" : "market",
    ai: can && mode ? { kind: mode === "preview" ? "website preview" : code ? "code" : typeof ai?.kind === "string" && ai.kind !== "website preview" ? ai.kind : aiKindOf(String(r.title ?? ""), field, also) /* a preview marking left from an old working title, on a row the rules now make whole (review of #62) */, what: typeof ai?.what === "string" ? ai.what : null, mode } : null,
  };
}

const VISUAL = /\b(logo|mark|icon|signage|sign|badge|emblem|token (?:image|picture|art)|picture|illustration|brand identity|visual identity|design concept|poster|banner|flyer|infographic|artwork|thumbnail|sticker|mascot|mock-?up)\b/i;
/** A picture (a poster, a banner, an illustration) rather than a mark: drawn whole, with its words. */
export const isPicture = (title: string) => /\b(posters?|flyers?|banners?|illustrations?|infographics?|thumbnails?|stickers?|pictures?|artwork)\b/i.test(title) && !/\b(logos?|brand(ing)?|identity)\b/i.test(title);
/** The title the form is chosen from: the working one when the row has it (review of #62). */
const formTitle = (r: { title: string; workTitle?: string }) => r.workTitle || r.title;
/** A raster picture (a hero image, a social post, a product render) made by the image model, not drawn as SVG (Studio as Claude, 2026-11-26). */
export const isPhoto = (r: Pick<AiRow, "title" | "ai"> & { workTitle?: string }) => isPhotoTitle(formTitle(r)); // the title, as aiMode reads it (review 2026-11-26)
/** A drawing comes with the text when the piece is something to look at. */
export const isVisual = (r: Pick<AiRow, "title" | "ai"> & { workTitle?: string }) => VISUAL.test(`${r.ai?.kind ?? ""} ${r.ai?.what ?? ""} ${formTitle(r)}`);

export const workHref = (planId: string, workId: string) => `/studio/${planId}/ai/${workId}`;
export const projectWorkHref = (code: string, workId: string) => `/projects/${code}?open=${workId}`;

/** Who may spend credits on Pantara AI work: whoever may post work (job.post), said in this work's words. The act and the page both read it. */
export function aiWorkAllowed(actor: Actor | null): { ok: true } | { ok: false; why: string } {
  const can = allowed(actor, "job.post", null);
  return can.ok || !can.why.startsWith("Only an owner or a manager") ? can : { ok: false, why: "Only an owner or a manager can spend credits on Pantara AI work." };
}

/** What a change of each size is charged as: a remake is the full piece again (client feedback 2026-11-08). */
export const CHANGE_KIND = { small: "ai_change_small", big: "ai_change_big", remake: AI_WORK_KIND } as const;
/** A redraw of the kept drawing (name, tagline, colours, another direction): unpriced (no credit_prices row) until a price is set
 *  (call 2026-11-26, 19:03: "It's not free"; design/OPEN-ASKS A1). Adding the row is the whole change. */
export const EDIT_KIND = "ai_edit";
/** What a first run of each size is charged as, after the free check (user decision 2026-11-08); large is the old flat price. */
export const RUN_KIND = { small: "ai_work_small", standard: "ai_work_std", large: AI_WORK_KIND } as const;
/** Rows written before credit_kind was kept: a change by its size, a first run at the flat price. */
export const creditKindOf = (size: string | null): string => (size === "small" || size === "big" || size === "remake" ? CHANGE_KIND[size] : AI_WORK_KIND);
/** The deliverable's form: a website preview, a picture, a drawing with its guide, or text. */
export const formOf = (r: Pick<AiRow, "title" | "ai"> & { workTitle?: string }): "text" | "visual" | "site" | "photo" => (r.ai?.mode !== "preview" && photoFirst(formTitle(r)) ? "photo" : r.ai?.mode === "preview" || r.ai?.kind === "website preview" || r.ai?.kind === "web prototype" || r.ai?.kind === "website" ? "site" : isPhoto(r) ? "photo" : isVisual(r) ? "visual" : "text");
