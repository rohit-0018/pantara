"use server";
// Sign-up's links question (client checklist, items 80.5 and 81): the links are saved, their public pages read (never LinkedIn's), and
// Pantara AI drafts the work card from them; each line arrives marked "Said by them" and the person keeps or drops it.
import "@/registry/jobs";
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { viewer } from "@/core/session";
import { saveLinks, draftWorkCard, decideImportedLine } from "@/modules/accounts/acts/links";
import { linksOf } from "@/modules/accounts/queries";
import { READABLE, pageFacts, type LinkKind, type Page } from "@/modules/accounts/links";
import { draftCardFrom } from "@/modules/accounts/links-draft";
import { fetchSite, scanFailure } from "@/modules/seo/analyse";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string).trim() : "");

export async function onboardLinksAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const saved = await saveLinks({ website: str(d, "website"), x: str(d, "x"), github: str(d, "github"), instagram: str(d, "instagram"), linkedin: str(d, "linkedin") });
  if (!saved.ok) return saved;
  const actor = await viewer();
  if (!actor) return saved;
  const { links } = await linksOf(actor.personId);
  const readable = links.filter((l) => READABLE.includes(l.kind as LinkKind));
  if (!readable.length) return { ...saved, href: `/start?step=${encodeURIComponent(str(d, "next") || "done")}` };
  // each public page read once, at most ten seconds, through the same judged fetch the business check uses (no private address)
  const reads = await Promise.all(readable.map(async (l) => {
    try {
      const r = await fetchSite(l.url);
      if (r.status >= 400) return { kind: l.kind as LinkKind, page: null, problem: `The page answered ${r.status}, so nothing was read from it.` };
      return { kind: l.kind as LinkKind, page: { kind: l.kind as LinkKind, url: l.url, ...pageFacts(r.body) } satisfies Page, problem: null };
    } catch (e) { return { kind: l.kind as LinkKind, page: null, problem: scanFailure(e) }; }
  }));
  const lines = await draftCardFrom(actor.personName, reads.flatMap((r) => (r.page ? [r.page] : [])));
  return draftWorkCard({ lines, reads: reads.map((r) => ({ kind: r.kind, problem: r.problem })) });
}

export async function decideLineAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return decideImportedLine({ id: str(d, "id"), keep: str(d, "keep") === "1" });
}
