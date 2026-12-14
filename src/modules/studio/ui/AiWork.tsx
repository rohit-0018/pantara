"use client";
// A piece Pantara AI made for a plan row, as a workspace (client call 2026-11-07, P12; feedback 2026-11-08): the drawing with its versions,
// edits and files, the guide in sections, a priced change, and every version. The text goes through Prose (React text nodes, never HTML).
// No word of "free" anywhere (call 2026-11-26, 18:40: "Why is it free? It's not free. This stuff uses credits."): a price is said when
// credits are charged and nothing is said when none are. Every download is a plain anchor with `download` (or a blob saved the same way),
// so pressing one never starts the page's loading bar (18:11).
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Outcome } from "@/core/act";
import { Button, ButtonLink } from "@/ui/prim";
import { SidePanel } from "@/modules/agent/ui/SidePanel";
import { useFormCompany } from "@/ui/FormCompany";
import { Mark, MarkThinking } from "@/ui/Mark";
import { WhyNot } from "@/ui/WhyNot";
import { Prose } from "@/modules/assistant/ui/Prose";
import { quoteAiWorkAction, runAiWorkAction, runCeilingAction } from "@/app/_actions/studio-ai";
import { send, download, fileName } from "./ai-send";
import { AiDrawing } from "./AiDrawing";
import { AiChange } from "./AiChange";
import { AiSite } from "./AiSite";
import { ShareLink } from "./ShareLink";
import { ReadyToPost } from "./ReadyToPost";
import { Learned } from "./Learned";
import { postsOf } from "@/core/engine/posts";

const POLL_MS = 4000;
/** a button that wraps its words rather than overflow the box it sits in */
const FIT = "max-w-full !whitespace-normal text-center leading-snug";

type Quote = { quoteId: string; delivers: string; credits: number; why: string; /** recommended model and what makes it (client 2026-12-02) */ model?: string };

/** "Ask Pantara AI": a check first (it costs nothing), then "Pantara AI can make: … · N credits" to confirm; the run starts only on Confirm and the page moves
 *  to the work. One client component for the canvas and the thread's board; pass `can` (aiWorkAllowed) from the server, and when it is not ok
 *  the reason stands in its place. */
const ceilings = new Map<string, Promise<number | null>>(); // per company acted for

export function RunAiWorkButton({ planId, seq, mode = "full", redo = false, size = "sm", can, oneTap = false }: {
  planId: string; seq: number; mode?: "full" | "preview"; redo?: boolean; size?: "sm" | "md"; can?: { ok: true } | { ok: false; why: string };
  /** "Build it · up to N credits": the check and the run on one press when the price is within what the button said (user 2026-11-25) */ oneTap?: boolean;
  /** no longer read: the price comes from the check */ credits?: number;
}) {
  const [refused, setRefused] = useState(false); // the free check said no: its reason stays, the button does not ask again (live check 2026-11-26)
  const [err, setErr] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [pending, start] = useTransition();
  const [upTo, setUpTo] = useState<number | null>(null);
  const as = useFormCompany();
  const router = useRouter();
  useEffect(() => {
    if (!oneTap || redo) return;
    let live = true;
    const key = as ?? "";
    if (!ceilings.has(key)) ceilings.set(key, runCeilingAction().catch(() => null));
    ceilings.get(key)!.then((n) => { if (n === null) ceilings.delete(key); if (live) setUpTo(n); });
    return () => { live = false; };
  }, [oneTap, redo, as]);
  if (can && !can.ok) return <WhyNot why={can.why} />;
  const ask = () => !pending && start(async () => {
    setErr(null);
    const out = await send(quoteAiWorkAction, { planId, seq: String(seq), ...(redo ? { redo: "1" } : {}) }, as);
    if (!out.ok) { setErr(out.says); setRefused(true); return; }
    const shows = out.shows as Partial<Quote> & { state?: string; workId?: string };
    if (shows.state === "quoted" && shows.quoteId && upTo !== null && (shows.credits ?? Infinity) <= upTo) {
      const run = await send(runAiWorkAction, { quoteId: shows.quoteId }, as);
      const workId = run.ok ? (run.shows as { workId?: string } | undefined)?.workId : undefined;
      // one tap stays where it was pressed: the chat opens the piece beside it, the project page expands it (agent/ui/useWorkLive OPEN_WORK)
      if (run.ok && workId) { window.dispatchEvent(new CustomEvent("pantara:open-work", { detail: { workId, auto: false } })); router.refresh(); }
      else if (run.ok && run.href) router.push(run.href); else if (run.ok) router.refresh(); else setErr(run.says);
      return;
    }
    if (shows.state === "quoted" && shows.quoteId) setQuote(shows as Quote);
    else if (oneTap && shows.workId) window.dispatchEvent(new CustomEvent("pantara:open-work", { detail: { workId: shows.workId, auto: false } }));
    else if (out.href) router.push(out.href); // already running or made: open it
  });
  const confirm = () => quote && !pending && start(async () => {
    const out = await send(runAiWorkAction, { quoteId: quote.quoteId }, as);
    if (out.ok && out.href) router.push(out.href); else if (out.ok) router.refresh(); else { setErr(out.says); setQuote(null); }
  });
  const label = redo ? "Make it again" : upTo !== null ? (upTo === 0 ? "Build it" : `Build it · up to ${upTo} credit${upTo === 1 ? "" : "s"}`) : mode === "preview" ? "Ask Pantara AI for a preview" : "Ask Pantara AI";
  const priced = quote?.credits ? ` · ${quote.credits} credit${quote.credits === 1 ? "" : "s"}` : "";
  return (
    // never wider than what holds it (call 2026-11-26, 18:06: "this button is halfway"): a long label wraps inside the button instead of
    // running past a tile that clips, as the brick's "Who does it" tile does
    <span className="inline-flex flex-wrap items-center gap-2 max-w-full min-w-0" aria-live="polite">
      {quote ? (
        <>
          <span className="basis-full text-[13px] text-ink"><b>Pantara AI can make:</b> {quote.delivers}{priced && <b className="tabular-nums">{priced}</b>}</span>
          {quote.model && <span className="basis-full text-[12.5px] text-ink-2">{quote.model}</span>}
          <Button type="button" size={size} tone="dark" onClick={confirm} aria-disabled={pending || undefined} aria-busy={pending || undefined} className={FIT}>{pending ? "Starting…" : `Confirm${priced}`}</Button>
          <Button type="button" size={size} tone="quiet" onClick={() => setQuote(null)}>Not now</Button>
        </>
      ) : (
        !refused && <Button type="button" size={size} tone={redo ? "line" : "dark"} onClick={ask} aria-disabled={pending || undefined} aria-busy={pending || undefined} className={FIT}>{pending ? "Checking…" : label}</Button>
      )}
      {err && <span role="status" className="basis-full text-[13px] text-ink-2">{err}</span>}
    </span>
  );
}

type Meta = { name: string; working: boolean; tagline?: string | null; palette: { name: string; hex: string }[]; type?: { heading: string; body: string } | null } | null;
export type AiWorkView = { /** the earlier changes it was made with (0135) */ learned?: string[]; id: string; planId: string; seq: number; kind: string; title: string; body: string | null; svg: string | null; html: string | null; meta: Meta; state: "running" | "done" | "failed"; credits: number; error: string | null; version: number; ask: string | null; /** a text piece also made as a file */ file?: "docx" | "xlsx" | "pptx" | null; /** a picture piece's image address */ picture?: string | null };
export type AiVersion = { id: string; version: number; state: string; credits: number; note: string | null; ask: string | null; href: string; at: string };

/** The guide cut at its '## ' headings: the first section open, the rest folded. */
function sections(body: string): { head: string | null; text: string }[] {
  const parts = body.split(/^##\s+/m);
  const out: { head: string | null; text: string }[] = parts[0]!.trim() ? [{ head: null, text: parts[0]!.trim() }] : [];
  for (const p of parts.slice(1)) { const nl = p.indexOf("\n"); out.push({ head: (nl < 0 ? p : p.slice(0, nl)).trim(), text: nl < 0 ? "" : p.slice(nl + 1).trim() }); }
  return out;
}

/** The guide read a section at a time (user 2026-11-26: "should be interactive"): its opening line, then a tab for each '## ' section, the
 *  picked one in a panel under the tabs. Arrow keys move between tabs. */
function GuideTabs({ parts }: { parts: { head: string | null; text: string }[] }) {
  const lead = parts.find((p) => p.head === null);
  const heads = parts.filter((p): p is { head: string; text: string } => p.head !== null);
  const [at, setAt] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (to: number) => { const k = (to + heads.length) % heads.length; setAt(k); tabs.current[k]?.focus(); };
  return (
    <div className="grid gap-4">
      {lead && <div className="text-[15px] leading-[1.6] text-ink max-w-[72ch]"><Prose text={lead.text} /></div>}
      {heads.length > 0 && (
        <>
          <div role="tablist" aria-label="Sections of the guide" className="flex flex-wrap gap-1.5"
            onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); move(at + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); move(at - 1); } }}>
            {heads.map((h, i) => (
              <button key={h.head} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`guide-tab-${i}`} aria-selected={i === at} aria-controls="guide-panel" tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}
                className={`min-h-9 max-w-full py-2 px-3.5 rounded-[18px] text-left text-[13px] leading-[1.3] font-semibold cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${i === at ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:text-ink hover:bg-line"}`}>{h.head}</button>
            ))}
          </div>
          <div key={at} id="guide-panel" role="tabpanel" aria-labelledby={`guide-tab-${at}`} className="arrive rounded-[18px] border border-line bg-paper px-5 py-4 text-[15px] leading-[1.6] text-ink" style={{ "--rise": "4px" } as React.CSSProperties}>
            <Prose text={heads[at]!.text} />
          </div>
        </>
      )}
    </div>
  );
}

export function AiWork({ work, objective, prices, can, versions, share }: { /** the public link while shared (studio.shareWork), else null */ share?: string | null;
  work: AiWorkView; objective: string; prices: { small: number; big: number; remake: number; edit?: number };
  /** aiWorkAllowed: a viewer sees why instead of the buttons */ can: { ok: true } | { ok: false; why: string }; versions: AiVersion[];
}) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  // a running piece is made in the background: the page reads it again until it lands
  useEffect(() => {
    if (work.state !== "running") return;
    const t = setTimeout(() => router.refresh(), POLL_MS); // chained on each read: an interval cancels its own refresh on a slow page
    return () => clearTimeout(t);
  }, [work, router]);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2000); return () => clearTimeout(t); }, [copied]);
  const guide = `# ${work.title}\n\n${work.body ?? ""}\n`;
  const copy = () => { void navigator.clipboard?.writeText(guide).then(() => setCopied(true), () => setCopied(false)); };
  const parts = work.body ? sections(work.body) : [];
  // the newest version that finished: what a change builds on; and an ask pressed "Try again" on, put back in the box
  const good = [...versions].filter((v) => v.state === "done" && v.id !== work.id).sort((a, b) => b.version - a.version)[0] ?? null;
  const base = work.state === "done" ? { id: work.id, version: work.version } : good ? { id: good.id, version: good.version } : null;
  const [retry, setRetry] = useState<string | null>(null);

  return (
    /* the piece on the left, its changes in the side panel on the right, as the project page lays out its Studio (user 2026-11-29:
       "properly aligned like in the project screen on the right side ... resizeable ... a common pattern"; agent/ui/SidePanel) */
    <div className="grid gap-5 w-full items-start lg:grid-cols-[minmax(0,1fr)_var(--studio-w,clamp(320px,28vw,400px))] lg:transition-[grid-template-columns] lg:duration-300 lg:ease-out motion-reduce:transition-none">
    <article className="grid gap-6 min-w-0" aria-labelledby="ai-work-title">
      {/* the head said once (user 2026-11-26): who made it and which version as two tags, the title, what it is for; the working name is
          the edit panel's to say, the credits the ring's */}
      <header className="grid gap-3 pb-5 border-b border-line">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-brand-soft text-brand-ink text-[12px] font-semibold"><Mark size={13} />Pantara AI</span>
          <span className="inline-flex items-center h-7 px-2.5 rounded-full bg-sunk text-ink-2 text-[12px] font-semibold tabular-nums">Version {work.version}</span>
          {work.ask && <span className="min-w-0 truncate text-[12.5px] text-ink-2">Changed on request: “{work.ask}”</span>}
        </div>
        <h1 id="ai-work-title" className="font-display font-[800] text-[30px] md:text-[38px] leading-[1.05] tracking-[-0.035em] text-ink">{work.title}</h1>
        <p className="text-[14px] text-ink-2">For {objective}</p>
      </header>

      <div aria-live="polite">
        {work.state === "running" && (
          <div className="rounded-[20px] bg-surface p-6 grid gap-2">
            <MarkThinking size={32}>Pantara AI is making this piece</MarkThinking>
            <p className="text-[13px] text-ink-2">It usually takes a minute or two. You can leave this page; it is kept here and you get a notice when it is ready.</p>
          </div>
        )}
        {work.state === "failed" && (
          <div className="rounded-[20px] bg-surface p-6 grid gap-3">
            <p className="text-[14px] text-ink">{work.error ?? `This piece did not finish.${work.credits ? " Your credits are back." : ""}`}</p>
            {/* nothing is lost: the words written before it stopped stay readable (client checklist 2026-12-14, item 34.5) */}
            {work.body && !work.svg && !work.html && <details className="rounded-[12px] border border-line bg-paper px-3 py-2"><summary className="cursor-pointer text-[13px] font-semibold text-ink">What it wrote before it stopped</summary><div className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-2">{work.body}</div></details>}
            {!work.ask && (can.ok ? <span><RunAiWorkButton planId={work.planId} seq={work.seq} redo /></span> : <WhyNot why={can.why} />)}
            {/* a change that did not finish: ask it again in one press (it is priced first), or go back to the last version that did */}
            {work.ask && good && (
              <div className="flex flex-wrap items-center gap-2">
                {can.ok && <Button type="button" size="sm" tone="dark" onClick={() => setRetry(work.ask)}>Try this change again</Button>}
                <ButtonLink href={good.href} size="sm" tone="quiet">Open version {good.version}</ButtonLink>
              </div>
            )}
          </div>
        )}
      </div>

      {work.state === "done" && (
        <>
          {work.picture && (
            <section aria-label={`Picture: ${work.title}`} className="rounded-[20px] bg-surface p-4 grid gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- the company's own stored picture, served at /f/ */}
              <img src={work.picture} alt={work.title} className="block w-full h-auto max-h-[78dvh] object-contain rounded-[14px] bg-sunk" />
              <ButtonLink href={`/studio/${work.planId}/ai/${work.id}/download`} size="sm" tone="dark" file className="justify-self-start">Download the picture</ButtonLink>
            </section>
          )}
          {work.state === "done" && share !== undefined && <ShareLink workId={work.id} href={share} can={can.ok} />}
          {work.html && <AiSite title={work.title} src={`/studio/${work.planId}/ai/${work.id}/preview`} />}
          {work.svg && <AiDrawing key={work.id} workId={work.id} title={work.title} svg={work.svg} meta={work.meta} can={can.ok} price={prices.edit ?? 0} />}
          <Learned asks={work.learned ?? []} />
          {!work.svg && !work.html && !work.picture && <ReadyToPost posts={postsOf(work.body)} />}
          {parts.length > 0 && !work.picture && (
            <section aria-labelledby="guide-h" className="rounded-[20px] bg-surface p-6 grid gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="guide-h" className="text-[15px] font-semibold text-ink flex-1">{work.svg ? "Brand guide" : work.html ? "Brief for the developer" : "The piece"}</h2>
                {work.file && <ButtonLink href={`/studio/${work.planId}/ai/${work.id}/download`} size="sm" tone="dark" file>Download .{work.file}</ButtonLink>}
                <Button type="button" size="sm" tone={work.file ? "quiet" : "dark"} onClick={() => download(fileName(work.title, "md"), new Blob([guide], { type: "text/markdown" }))}>Download {work.svg ? "guide" : "it"} (.md)</Button>
                <Button type="button" size="sm" tone="quiet" onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
                <span aria-live="polite" className="sr-only">{copied ? "Copied to the clipboard" : ""}</span>
              </div>
              <GuideTabs parts={parts} />
            </section>
          )}
        </>
      )}


      <ButtonLink href={`/studio/${work.planId}`} size="sm" tone="quiet" className="justify-self-start">Back to the plan</ButtonLink>
    </article>
    <SidePanel title={work.title} heading="Changes" storageKey="ai-work.changes" height="lg:h-[calc(100dvh-136px)]">
      <ChangeThread versions={versions} current={work.id} />
      <div className="mt-auto grid gap-2 pt-3 border-t border-line">
        {/* a change builds on the newest version that finished: this one, or, while it runs or after it failed, the one before
            (prod 2026-11-29: a failed remake left "nothing to change" though version 1 was fine) */}
        {!can.ok ? <WhyNot why={can.why} />
          : base ? <>
              {base.id !== work.id && <p className="text-[12.5px] text-ink-2">{work.state === "running" ? "This version is still being made." : "This version did not finish."} A change builds on version {base.version}.</p>}
              <AiChange key={`${base.id}-${retry ?? ""}`} workId={base.id} prices={prices} inPanel initial={retry ?? undefined} />
            </>
          : <p className="text-[13px] text-ink-2">{work.state === "running" ? "Ask for a change once this version is ready." : "Nothing has finished yet, so there is nothing to change. Try it again from the left."}</p>}
      </div>
    </SidePanel>
    </div>
  );
}

/** The piece's versions as the panel's thread, oldest first: what was asked for each, what it cost, and which one is open. */
function ChangeThread({ versions, current }: { versions: AiVersion[]; current: string }) {
  const list = [...versions].sort((a, b) => a.version - b.version);
  return (
    <ol aria-label="Versions" className="flex-1 min-h-0 overflow-y-auto grid content-start gap-2 -mx-1 px-1">
      {list.map((v) => {
        const on = v.id === current;
        return (
          <li key={v.id} className="grid gap-1.5">
            {v.ask && <p className="justify-self-end max-w-[90%] rounded-[16px] rounded-br-[6px] bg-sunk px-3 py-2 text-[13px] text-ink break-words">{v.ask}</p>}
            <Link href={v.href} aria-current={on ? "page" : undefined} className={`flex items-baseline gap-2 rounded-[14px] border px-3 py-2 text-[13px] transition-colors ${on ? "border-ink/25 bg-surface text-ink" : "border-line text-ink-2 hover:border-ink/25 hover:text-ink"}`}>
              <Mark size={12} />
              <b className="text-ink shrink-0">Version {v.version}</b>
              <span className="flex-1 min-w-0 truncate">{v.note ?? (v.ask ? "made from your ask" : "first made")}{v.state !== "done" ? ` · ${v.state === "running" ? "being made" : "did not finish"}` : ""}</span>
              {v.credits > 0 && <span className="tabular-nums shrink-0">{v.credits} credit{v.credits === 1 ? "" : "s"}</span>}
              {on && <span className="shrink-0 text-[11px] font-semibold text-brand-ink">Open</span>}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
