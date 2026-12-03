// A piece Pantara AI made, shared by its company (studio.shareWork; owner 2026-11-28: "a shareable link for any type of result… like
// Claude's artifacts"): readable by anyone with the link, signed in or not, only while it is shared. A website opens as the live page in a
// sandboxed frame of its own address; a logo shows its directions; a written piece reads as a page. Not indexed: a link is shared by hand.
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { sharedWork } from "@/modules/studio/ai-queries";
import { svgUrl } from "@/modules/studio/svg-edit";
import { Prose } from "@/modules/assistant/ui/Prose";
import { Mark } from "@/ui/Mark";
import { SITE_SANDBOX } from "@/core/engine/sandbox";

type P = { params: Promise<{ handle: string; id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { handle, id } = await params;
  const w = await sharedWork(handle, id);
  return { title: w ? `${w.title} · ${w.company}` : "Not shared", robots: { index: false, follow: false }, ...(w ? { description: `Made by Pantara AI for ${w.company}.` } : {}) };
}

export default async function SharedPiece({ params }: P) {
  const { handle, id } = await params;
  const w = await sharedWork(handle, id);
  if (!w) notFound();
  const concepts = (w.meta?.concepts ?? []).filter(Boolean);
  const body = (w.body ?? "").replace(/^#\s+[^\n]*\n+/, "");
  return (
    <main className="mx-auto w-full max-w-[960px] px-4 py-8 grid gap-6">
      <header className="grid gap-2">
        <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-2"><Mark size={16} />Made by Pantara AI for <Link href={`/record/${w.handle}`} className="text-ink underline underline-offset-2">{w.company}</Link></p>
        <h1 className="font-display font-[700] text-[clamp(26px,4vw,40px)] leading-[1.05] tracking-[-0.02em] text-ink">{w.title}</h1>
      </header>
      {w.html && (
        <section aria-label="The website" className="grid gap-2">
          <iframe sandbox={SITE_SANDBOX} src={`/p/${w.handle}/${id}/site`} title={w.title} referrerPolicy="no-referrer" className="w-full h-[78dvh] rounded-[16px] border border-line bg-white" />
          <a href={`/p/${w.handle}/${id}/site`} target="_blank" rel="noopener noreferrer" className="justify-self-start text-[13px] font-semibold underline underline-offset-2">Open the website on its own</a>
        </section>
      )}
      {w.svg && (
        <section aria-label="The design" className="grid gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- a sanitised drawing as a data URL, never markup in the page */}
          <img src={svgUrl(w.svg)} alt={w.title} className="block w-full max-h-[60dvh] object-contain rounded-[16px] bg-surface p-6" />
          {concepts.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" aria-label="Other directions">
              {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
              {concepts.map((c, i) => <img key={i} src={svgUrl(c)} alt={`${w.title}, direction ${i + 2}`} className="block w-full aspect-square object-contain rounded-[14px] bg-surface p-3" />)}
            </div>
          )}
        </section>
      )}
      {body.trim() && <article className="rounded-[20px] bg-surface p-6"><Prose text={body} /></article>}
      <footer className="text-[12px] text-ink-3">Shared by {w.company}. Made with <Link href="/welcome" className="underline underline-offset-2">Pantara</Link>.</footer>
    </main>
  );
}
