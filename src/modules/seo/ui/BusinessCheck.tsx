"use client";
// A business check (Checklist 25): four parts, the website, the Google listing, its reviews and what AI assistants say, each with what
// was found; every problem has a Fix it that opens the Studio with the ask in its box (studio ?ask=, filled and never sent). The page reads
// itself again every few seconds while a part is still running.
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mark } from "@/ui/Mark";
import type { CheckView, PartState } from "../check-queries";
import type { CheckFinding } from "../google-check";

const POLL_MS = 4000;
export const fixHref = (ask: string) => `/studio?ask=${encodeURIComponent(ask.slice(0, 1400))}`;
const STATE: Record<PartState, string> = { running: "Checking…", done: "", failed: "Not read", off: "Not checked" };

function Row({ f, canAct }: { f: CheckFinding; canAct: boolean }) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 items-start py-2.5 border-t border-line first:border-t-0">
      <span aria-hidden className={`mt-1 h-2.5 w-2.5 rounded-full ${f.ok ? "bg-confirmed" : "bg-disputed"}`} />
      <span className="grid gap-0.5 min-w-0">
        <span className="text-[13.5px] text-ink break-words"><span className="sr-only">{f.ok ? "Fine: " : "Problem: "}</span>{f.says}</span>
        {f.fix && <span className="text-[12.5px] text-ink-3 break-words">{f.fix}</span>}
      </span>
      {!f.ok && f.ask && canAct && (
        <Link href={fixHref(f.ask)} className="col-start-2 justify-self-start inline-flex items-center gap-1.5 h-9 tap-44 rounded-full bg-ink text-paper px-3.5 text-[13px] font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          <Mark size={13} />Fix it
        </Link>
      )}
    </li>
  );
}

function Part({ title, state, note, findings, canAct, head }: { title: string; state: PartState; note: string | null; findings: CheckFinding[]; canAct: boolean; head?: React.ReactNode }) {
  const bad = findings.filter((f) => !f.ok);
  const sorted = [...bad, ...findings.filter((f) => f.ok)];
  return (
    <section aria-label={title} className="rounded-[20px] bg-surface p-5 grid gap-3 min-w-0">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 className="font-sans font-[650] text-[17px] tracking-[-0.02em]">{title}</h2>
        <span className={`text-[12.5px] font-semibold ${state === "running" ? "text-ink-3 animate-pulse motion-reduce:animate-none" : bad.length ? "text-disputed-deep" : "text-ink-3"}`}>
          {state === "done" ? (findings.length ? (bad.length ? `${bad.length} to fix` : "All good") : "") : STATE[state]}
        </span>
      </div>
      {head}
      {note && <p className="text-[13px] text-ink-2">{note}</p>}
      {sorted.length > 0 && <ul className="grid">{sorted.map((f) => <Row key={f.key} f={f} canAct={canAct} />)}</ul>}
    </section>
  );
}

/** "named by gpt-4o and gemini, not by sonar": one line per question, each engine once (QA 15 Dec L4). */
export function byLine(by: { engine: string; named: boolean }[]): string {
  const yes = by.filter((e) => e.named).map((e) => e.engine), no = by.filter((e) => !e.named).map((e) => e.engine);
  return [yes.length ? `named by ${yes.join(", ")}` : "", no.length ? `${yes.length ? "not" : "not named"} by ${no.join(", ")}` : ""].filter(Boolean).join("; ");
}

export function BusinessCheck({ c, canAct }: { c: CheckView; canAct: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!c.running) return;
    const t = setInterval(() => { if (!document.hidden) router.refresh(); }, POLL_MS);
    return () => clearInterval(t);
  }, [c.running, router]);
  const reviews = c.google.findings.filter((f) => f.part === "reviews"), profile = c.google.findings.filter((f) => f.part === "google");
  const l = c.google.listing;
  return (
    <div className="grid gap-4 min-w-0" aria-busy={c.running}>
      <Part title="Website" state={c.website.state} note={c.website.note} findings={c.website.findings} canAct={canAct}
        head={c.website.score !== null ? <p className="text-[13px] text-ink-2">{c.website.score} out of 100 of the checks pass on <a href={c.site} target="_blank" rel="noreferrer" className="underline underline-offset-2">{c.host}</a>.</p> : null} />
      <Part title="Google profile" state={c.google.state} note={c.google.note} findings={profile} canAct={canAct}
        head={l?.mapsUrl ? <p className="text-[13px] text-ink-2"><a href={l.mapsUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">Open the listing on Google Maps</a>{l.address ? ` · ${l.address}` : ""}</p> : null} />
      <Part title="Reviews" state={c.google.state === "done" && !reviews.length ? "done" : c.google.state} note={c.google.state === "done" && !l ? "With no Google listing there are no Google reviews to read." : c.google.state === "done" ? null : c.google.note} findings={reviews} canAct={canAct} />
      <Part title="AI answers" state={c.ai.state} note={c.ai.note} findings={c.ai.findings} canAct={canAct}
        head={c.ai.questions.length ? (
          <ul className="grid gap-1 text-[13px] text-ink-2">{c.ai.questions.map((q) => <li key={q.prompt} className="break-words">“{q.prompt}”: {byLine(q.by)}</li>)}</ul>
        ) : null} />
      {c.ai.runId && <p className="text-[12.5px] text-ink-3"><Link href={`/seo/ai?run=${c.ai.runId}`} className="underline underline-offset-2">Read the full AI answers</Link></p>}
    </div>
  );
}
