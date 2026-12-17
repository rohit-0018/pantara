// Drafting the work card from a person's public pages (client checklist, item 80.5): Pantara AI when a model is on, the rules otherwise.
// Only lines a page said, each naming its page; LinkedIn is never among the pages (links.ts READABLE).
import { engine } from "@/core/ports/engine";
import { log } from "@/core/log";
import { draftByRules, READABLE, type DraftLine, type Page, type LinkKind } from "./links";

export async function draftCardFrom(name: string | null, pages: Page[]): Promise<DraftLine[]> {
  const readable = pages.filter((p) => READABLE.includes(p.kind) && (p.title || p.description || p.text));
  if (!readable.length) return [];
  const e = await engine();
  if (e.draftCard) {
    const got = await e.draftCard({ name, pages: readable }).catch((err: unknown) => { log.warn({ err: String(err) }, "drafting a work card failed"); return null; });
    if (got?.ok) {
      const urlOf = (k: string) => readable.find((p) => p.kind === k)?.url ?? "";
      const out: DraftLine[] = [];
      if (got.headline) out.push({ part: "headline", body: got.headline.body, kind: got.headline.from as LinkKind, url: urlOf(got.headline.from) });
      if (got.bio) out.push({ part: "bio", body: got.bio.body, kind: got.bio.from as LinkKind, url: urlOf(got.bio.from) });
      if (out.length) return out;
    }
  }
  return draftByRules(readable);
}
