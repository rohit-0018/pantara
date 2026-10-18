"use client";
// A crash produces a recoverable page with a code the member can quote, never a blank screen (SPEC §Platform · 21).
// Most failures seen on the host were not crashes but a tab still running the build before a deploy, or the few seconds the host
// switches over (Rohit, 2026-10-17). Those are fixed by loading the page afresh, so that is done once by itself, and the button does
// a full load too: React's reset() only re-renders the same stale code.
import { useEffect, useState } from "react";
import { reportFault } from "./_actions/faults";

const STALE = /ChunkLoadError|Loading chunk|Failed to fetch|Failed to find Server Action|unexpected response was received from the server|NetworkError|Load failed|fetch failed|502|503|504/i;

export default function ErrorPage({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  const stale = STALE.test(`${error.name} ${error.message}`);
  const [reloading, setReloading] = useState(false);
  useEffect(() => {
    if (stale) {
      // once per page per minute, so a page that really fails does not reload forever
      const key = `pantara:reloaded:${window.location.pathname}`;
      let last = 0; try { last = Number(sessionStorage.getItem(key) ?? 0); } catch {}
      if (Date.now() - last > 60_000) {
        try { sessionStorage.setItem(key, String(Date.now())); } catch {}
        const id = requestAnimationFrame(() => { setReloading(true); window.location.reload(); });
        return () => cancelAnimationFrame(id);
      }
    }
    reportFault(error.message, error.stack ?? null, error.digest ?? null, window.location.pathname).then(setCode).catch(() => setCode(null));
  }, [error, stale]);
  if (reloading) return <p className="max-w-[520px] mx-auto mt-10 text-[14px] text-ink-2">Pantara was just updated. Loading the page again…</p>;
  return (
    <div className="max-w-[520px] mx-auto mt-10">
      <p className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">This page did not load</p>
      <h1 className="font-display font-[800] text-[28px] tracking-[-0.03em] mt-2">{stale ? "The connection dropped for a moment" : "Something on this page failed"}</h1>
      <p className="text-[14px] text-ink-2 mt-3">{stale ? "Pantara may have just been updated. Load the page again; nothing you did was lost." : "The rest of Pantara is unaffected and nothing you did was lost. Loading the page again usually fixes it."}</p>
      {code && <p className="text-[13px] mt-3">If it keeps happening, write to support and quote <span className="font-mono font-semibold whitespace-nowrap">{code}</span>.</p>}
      <div className="mt-5 flex gap-3 flex-wrap">
        <button onClick={() => window.location.reload()} className="rounded-full bg-brand text-ink px-5 py-2.5 text-[14px] font-semibold">Load the page again</button>
        {/* a plain link on purpose: after a deploy only a full page load brings the new build; <Link> would keep the stale one */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="rounded-full bg-sunk px-5 py-2.5 text-[14px] font-semibold">Go to Home</a>
        <a href={`/help${code ? `?fault=${code}` : ""}`} className="rounded-full px-5 py-2.5 text-[14px] font-semibold underline">Report this</a>
      </div>
    </div>
  );
}
