// A run's AI-answers report, shared by its company (seo.shareRun): its frozen figures with their counts, the sites cited, how far to trust it
// and how it was measured, for anyone with the link while it is shared. The answers' own words stay private. Not indexed.
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { sharedRun } from "@/modules/seo/ai-queries";
import { Mark } from "@/ui/Mark";

type P = { params: Promise<{ handle: string; id: string }> };
const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { handle, id } = await params;
  const r = await sharedRun(handle, id);
  return { title: r ? `AI answers: ${r.brand}` : "Not shared", robots: { index: false, follow: false } };
}

export default async function SharedReport({ params }: P) {
  const { handle, id } = await params;
  const r = await sharedRun(handle, id);
  if (!r) notFound();
  return (
    <main className="mx-auto w-full max-w-[960px] px-4 py-8 grid gap-6">
      <header className="grid gap-2">
        <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-2"><Mark size={16} />AI answers report for <Link href={`/record/${r.handle}`} className="text-ink underline underline-offset-2">{r.company}</Link></p>
        <h1 className="font-display font-[800] text-[clamp(26px,4vw,40px)] leading-[1.05] tracking-[-0.03em]">{r.brand}: what AI engines answer</h1>
        <p className="text-[13px] text-ink-3">Run of {new Date(r.run.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{r.metrics.headline.filter((m) => m.type !== "not_tested").map((m) => (
        <li key={m.key} className="rounded-[18px] border border-line bg-surface p-4 grid gap-1">
          <span className="text-[12px] font-semibold text-ink-3">{m.label}</span>
          <span className="font-display text-[30px] font-[800] tabular-nums">{m.type === "failed" ? "Failed" : pct(m.value)}</span>
          <span className="text-[12px] text-ink-2">{m.num} of {m.den} answers{m.type === "derived" ? " · read by the classifier" : ""}</span>
          <span className="text-[11.5px] text-ink-3">{m.rule}</span>
        </li>
      ))}</ul>
      {r.sources.top.length > 0 && <section className="rounded-[20px] border border-line bg-surface p-5 grid gap-2"><h2 className="text-[15px] font-semibold">Sites the answers cite</h2>
        <ol className="grid gap-1 text-[13px]">{r.sources.top.map((t) => <li key={t.domain} className="flex justify-between"><span>{t.domain}</span><span className="tabular-nums text-ink-2">{t.n}</span></li>)}</ol></section>}
      <section className="rounded-[20px] border border-line bg-surface p-5 grid gap-2"><h2 className="text-[15px] font-semibold">How far to trust it</h2>
        <ul className="grid gap-1 text-[13px]">{r.quality.map((q) => <li key={q.key}><b>{q.label}:</b> <span className="text-ink-2">{q.says}</span></li>)}</ul></section>
      <section className="rounded-[16px] bg-sunk p-4 text-[12.5px] text-ink-2 grid gap-1"><b className="text-ink">How this was measured</b>{r.methodology.map((m, i) => <span key={i}>{m}</span>)}</section>
      <footer className="text-[12px] text-ink-3">Shared by {r.company}. Made with <Link href="/welcome" className="underline">Pantara</Link>.</footer>
    </main>
  );
}
