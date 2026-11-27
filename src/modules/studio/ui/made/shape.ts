// Everything Pantara AI made for the company (call 2026-11-26, 18:27: "there needs to be navigation towards all the Pantara done tasks... full
// page boxes don't fit, too much text, not clean. Interactive: you can add or change certain things"): the newest version of every piece,
// read through the Studio's own queries (plansOf, resultsOf, aiWorkById), as small cards. Pure; the page draws the strings that come out.
import { svgUrl } from "../../svg-edit";

export type MadeKind = "visual" | "site" | "photo" | "text";
export type MadeCard = {
  id: string; href: string; title: string; kind: MadeKind; state: "running" | "done" | "failed"; version: number;
  /** the plan it was made for, as its objective */ plan: string;
  /** what the card shows: the drawing or the picture, else nothing (a page and a text show their kind's mark) */ thumb: string | null;
  /** a file to keep, a plain anchor with `download` (the route answers with an attachment) */ download: string | null;
  /** the change box on the piece's page */ change: string | null;
};
export type Result = { workId: string; planId: string; kind: string; title: string; state: "running" | "done" | "failed"; version: number; href: string };
export type Shown = { svg: string | null; picture_id: string | null } | null;

export const KIND_WORDS: Record<MadeKind, { one: string; many: string }> = {
  visual: { one: "Logo or drawing", many: "Logos and drawings" }, site: { one: "Page", many: "Pages" }, photo: { one: "Picture", many: "Pictures" }, text: { one: "Text", many: "Texts" },
};
export const kindOf = (k: string): MadeKind => (k === "visual" || k === "site" || k === "photo" ? k : "text");

/** A result as a card; `shown` is the piece read whole (its drawing, its picture), when it was. */
export function madeCard(r: Result, plan: string, shown: Shown): MadeCard {
  const kind = shown?.picture_id ? "photo" : kindOf(r.kind); // a picture is known by its stored image, whatever row made it
  const done = r.state === "done";
  const thumb = done && shown ? (shown.picture_id ? `/f/${shown.picture_id}` : shown.svg ? svgUrl(shown.svg) : null) : null;
  return { id: r.workId, href: r.href, title: r.title, kind, state: r.state, version: r.version, plan, thumb,
    download: done ? `/studio/${r.planId}/ai/${r.workId}/download` : null, change: done ? `${r.href}#change` : null };
}

/** How many of each kind, for the filter: only the kinds there are. */
export function kindsOf(cards: MadeCard[]): { kind: MadeKind; n: number }[] {
  return (["visual", "site", "text", "photo"] as const).map((kind) => ({ kind, n: cards.filter((c) => c.kind === kind).length })).filter((k) => k.n > 0);
}
