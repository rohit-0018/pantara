"use client";
// A crash produces a recoverable page with a code the member can quote, never a blank screen (SPEC §Platform · 21).
import { useEffect, useState } from "react";
import { reportFault } from "./_actions/faults";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => { reportFault(error.message, error.stack ?? null, error.digest ?? null, typeof window !== "undefined" ? window.location.pathname : null).then(setCode).catch(() => setCode(null)); }, [error]);
  return (
    <div className="max-w-[520px] mx-auto mt-10">
      <p className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">This page did not load</p>
      <h1 className="font-display font-[800] text-[28px] tracking-[-0.03em] mt-2">Something on this page failed</h1>
      <p className="text-[14px] text-ink-2 mt-3">The rest of Pantara is unaffected and nothing you did was lost. Trying again is worth one press.</p>
      {code && <p className="text-[13px] mt-3">If you write to support, quote <span className="font-mono font-semibold">{code}</span>.</p>}
      <div className="mt-5 flex gap-3">
        <button onClick={reset} className="rounded-full bg-brand text-ink px-5 py-2.5 text-[14px] font-semibold">Try this page again</button>
        <a href={`/help${code ? `?fault=${code}` : ""}`} className="rounded-full bg-sunk px-5 py-2.5 text-[14px] font-semibold">Report this</a>
      </div>
    </div>
  );
}
