"use client";
// A crash produces a recoverable page with a code the member can quote, never a blank screen (SPEC §Platform · 21).
// Most failures seen on the host were not crashes but a tab still running the build before a deploy, or the few seconds the host
// switches over (Rohit, 2026-10-17). Those are fixed by loading the page afresh, so that is done once by itself, and the button does
// a full load too: React's reset() only re-renders the same stale code. The mark stands over it with its green square knocked out of its
// slot (Kirill 2026-12-08); what used to be two sentences is a chip and the code.
import { useEffect, useState } from "react";
import { reportFault } from "./_actions/faults";
import { Button, ButtonLink } from "@/ui/prim";
import { MarkThinking } from "@/ui/Mark";
import { BrandMark } from "@/ui/brand/BrandMark";

const STALE = /ChunkLoadError|Loading chunk|Failed to fetch|Failed to find Server Action|unexpected response was received from the server|NetworkError|Load failed|fetch failed|502|503|504/i;

const CHIP = "inline-flex items-center gap-1.5 rounded-full bg-sunk px-3 py-1 text-[12.5px] font-semibold text-ink-2";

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
  if (reloading) return <div className="max-w-[520px] mx-auto mt-10"><MarkThinking size={22}>Pantara was just updated. Loading the page again…</MarkThinking></div>;
  return (
    <div className="max-w-[560px] mx-auto mt-10 rounded-[22px] bg-surface p-6 md:p-8 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <BrandMark moment="lost" size={64} />
      <p className="text-[12.5px] font-semibold text-ink-3 mt-5">This page did not load</p>
      <h1 className="font-display font-[800] text-[28px] leading-[1.1] tracking-[-0.03em] mt-1.5">{stale ? "The connection dropped for a moment" : "Something on this page failed"}</h1>
      <div className="mt-4 flex gap-2 flex-wrap">
        <span className={CHIP}>Nothing you did was lost</span>
        {code && <span className={CHIP}>Code <span className="font-mono text-ink whitespace-nowrap">{code}</span></span>}
      </div>
      <div className="mt-6 flex gap-3 flex-wrap items-center">
        <Button onClick={() => window.location.reload()}>Load the page again</Button>
        {/* a plain link on purpose: after a deploy only a full page load brings the new build; <Link> would keep the stale one */}
        <ButtonLink href="/" plain tone="line">Go to Home</ButtonLink>
        <a href={`/help${code ? `?fault=${code}` : ""}`} className="text-[14px] font-semibold underline">Report this</a>
      </div>
    </div>
  );
}
