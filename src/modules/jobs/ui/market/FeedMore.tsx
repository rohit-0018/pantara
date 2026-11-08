"use client";
// The feed scrolls on without end: when the foot of the list comes within reach, the next page is fetched (moreMarketAction re-reads
// the filters from the address, server-side) and laid under the rest. With no script, "Older jobs" pages the old way. The page keys
// this by its filters, so a new filter starts the feed afresh rather than appending to the old list.
import { Fragment, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { moreMarketAction } from "@/app/_actions/market";

export function FeedMore({ query, cursor, olderHref, shown }: { /** the page's own query string, filters and all */ query: string; cursor: string | null; olderHref: string | null; /** posts the first page drew */ shown: number }) {
  const [pages, setPages] = useState<React.ReactNode[]>([]);
  const [next, setNext] = useState(cursor);
  const [count, setCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const foot = useRef<HTMLDivElement>(null);
  const busy = useRef(false); // one fetch at a time: the observer can fire again before the first page lands

  const load = useCallback(() => {
    if (!next || busy.current) return;
    busy.current = true;
    start(async () => {
      try {
        const r = await moreMarketAction(query, next);
        setPages((p) => [...p, r.posts]);
        setCount((n) => n + 1);
        setNext(r.next);
        setFailed(false);
      } catch { setFailed(true); } finally { busy.current = false; }
    });
  }, [next, query]);

  useEffect(() => {
    const el = foot.current;
    if (!el || !next || failed) return;
    // well before the foot shows, so the next posts are already there when the reader reaches them
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) load(); }, { rootMargin: "1200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [next, failed, load]);

  return (
    <>
      {pages.map((p, i) => <Fragment key={i}>{p}</Fragment>)}
      <div ref={foot} className="col-span-full grid place-items-center py-6 text-[13px] text-ink-3 min-h-16">
        {next ? (failed
          ? <button type="button" onClick={load} className="rounded-full bg-sunk px-5 h-10 font-semibold text-ink hover:bg-[color-mix(in_srgb,var(--color-brand)_18%,transparent)]">The next jobs did not load. Try again</button>
          : <span className="inline-flex items-center gap-2.5"><span aria-hidden className="size-4 rounded-full border-2 border-line border-t-brand animate-spin" />{pending ? "Loading more jobs" : "More jobs below"}</span>)
          : <span>{shown + count > 0 ? "That is every job that fits." : ""}</span>}
        {/* no script: page the old way */}
        {olderHref && <noscript><a href={olderHref} className="underline font-semibold text-ink">Older jobs</a></noscript>}
      </div>
      <p className="sr-only" role="status" aria-live="polite">{count > 0 ? `Loaded ${count} more ${count === 1 ? "page" : "pages"} of jobs.` : ""}</p>
    </>
  );
}
