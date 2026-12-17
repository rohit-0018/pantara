// A result its owner shared (Checklist Part 5 item 74): the free business check, the live website's latest check or a finished milestone,
// readable by anyone with the link, signed in or not, only while it is shared, with a link back to Pantara. A stopped or unknown link is
// Not found. Not indexed: a link is shared by hand; its preview carries the result's own title and line.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OG_IMAGES } from "@/core/og";
import { sharedResult, type SharedResult } from "@/modules/outcomes/share-queries";
import { Mark } from "@/ui/Mark";

type P = { params: Promise<{ id: string }> };

function titleOf(r: SharedResult): { title: string; line: string } {
  if (r.kind === "business_check") return { title: `${r.company}: business check of ${r.host}`, line: r.website?.score != null ? `Website ${r.website.score}/100, ${r.website.passed} of ${r.website.all} checks passed. Checked by Pantara.` : "A business check by Pantara." };
  if (r.kind === "website") return { title: `${r.host}: ${r.score ?? "?"}/100 on Pantara's website check`, line: `${r.passed} of ${r.all} checks passed${r.weekly ? ", checked every week" : ""}. ${r.company} on Pantara.` };
  return { title: `${r.company} finished: ${r.m.goal}`, line: `${r.m.done} of ${r.m.all} jobs done on Pantara${r.m.bricks.some((b) => b.result) ? ", with results measured before and after" : ""}.` };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const r = await sharedResult(id);
  if (!r) return { title: "Not shared", robots: { index: false, follow: false } };
  const { title, line } = titleOf(r);
  return { title, description: line, robots: { index: false, follow: true }, openGraph: { title, description: line, type: "article", siteName: "Pantara", images: OG_IMAGES }, twitter: { card: "summary_large_image", title, description: line } };
}

const when = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export default async function Shared({ params }: P) {
  const { id } = await params;
  const r = await sharedResult(id);
  if (!r) notFound();
  const { title, line } = titleOf(r);
  const box = "grid gap-1 rounded-[16px] bg-surface p-4";
  return (
    <main className="mx-auto w-full max-w-[760px] px-4 py-8 grid gap-5">
      <header className="grid gap-2">
        <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-2"><Mark size={16} />Shared by <Link href={`/record/${r.handle}`} className="text-ink underline underline-offset-2">{r.company}</Link> from Pantara</p>
        <h1 className="font-display font-[700] text-[clamp(24px,4vw,36px)] leading-[1.08] tracking-[-0.02em] text-ink [overflow-wrap:anywhere]">{title}</h1>
        <p className="text-[14px] text-ink-2">{line}</p>
      </header>
      {r.kind === "business_check" && (
        <section aria-label="The business check" className="grid gap-3 sm:grid-cols-3">
          <div className={box}><span className="text-[12px] font-semibold text-ink-3">Website</span><span className="text-[22px] font-semibold tabular-nums">{r.website?.score != null ? `${r.website.score}/100` : "Not read"}</span>{r.website && <span className="text-[12.5px] text-ink-2">{r.website.passed} of {r.website.all} checks passed</span>}</div>
          <div className={box}><span className="text-[12px] font-semibold text-ink-3">AI assistants</span><span className="text-[22px] font-semibold tabular-nums">{r.ai ? `${r.ai.named} of ${r.ai.asked}` : "Not asked"}</span>{r.ai && <span className="text-[12.5px] text-ink-2">answers named the business</span>}</div>
          <div className={box}><span className="text-[12px] font-semibold text-ink-3">Google</span><span className="text-[22px] font-semibold tabular-nums">{r.google?.rating != null ? `${r.google.rating}★` : "Not read"}</span>{r.google && <span className="text-[12.5px] text-ink-2">{r.google.reviews} review{r.google.reviews === 1 ? "" : "s"}</span>}</div>
          <p className="sm:col-span-3 text-[12.5px] text-ink-3">Checked {when(r.at)}.</p>
        </section>
      )}
      {r.kind === "website" && (
        <section aria-label="The website's check" className={box}>
          <span className="text-[12px] font-semibold text-ink-3">Website check of <a href={r.site} rel="nofollow noopener noreferrer" target="_blank" className="underline underline-offset-2">{r.host}</a></span>
          <span className="text-[28px] font-semibold tabular-nums">{r.score ?? "?"}/100</span>
          <span className="text-[13px] text-ink-2">{r.passed} of {r.all} checks passed · checked {when(r.at)}{r.before !== null && r.score !== null ? ` · ${r.score >= r.before ? "up" : "down"} from ${r.before}/100 the check before` : ""}</span>
        </section>
      )}
      {r.kind === "milestone" && (
        <section aria-label="The milestone" className="grid gap-2">
          {r.m.project && <p className="text-[13px] text-ink-2">Part of {r.m.project}{r.m.finishedAt ? `, finished ${when(r.m.finishedAt)}` : ""}.</p>}
          {r.m.successMeasure && <p className="text-[13px] text-ink-2">Success measured as: {r.m.successMeasure}</p>}
          <ul className="grid gap-2">
            {r.m.bricks.map((b) => (
              <li key={b.seq} className={box}>
                <span className="text-[14px] font-semibold text-ink [overflow-wrap:anywhere]">✓ {b.title}</span>
                <span className="text-[12.5px] text-ink-2">Done by {b.who.handle ? <Link href={`/record/${b.who.handle}`} className="underline underline-offset-2">{b.who.name}</Link> : b.who.name}{b.result ? ` · ${b.result}` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <footer className="grid gap-2 rounded-[16px] border border-line p-4">
        <p className="text-[13.5px] text-ink">Pantara is where businesses get real work done, checked by both sides, with every result kept on record.</p>
        <Link href="/welcome" className="justify-self-start text-[13.5px] font-semibold underline underline-offset-2">See Pantara, and get your free business check</Link>
      </footer>
    </main>
  );
}
