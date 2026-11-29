"use client";
// Post many jobs from a spreadsheet (House; Plans doc; design/37 #21): pick a CSV, see every row read (ready, or what is wrong with it),
// post the ready ones; each is posted as if by hand, and what happened to each comes back with a link to the job.
import { useState, useTransition } from "react";
import { BULK_COLUMNS, BULK_MAX, parseBulk, type BulkRow } from "../../bulk";
import { postManyAction, type BulkResult } from "@/app/_actions/jobs-bulk";

const SAMPLE = `${BULK_COLUMNS.join(",")}\nLanding page for the launch,"One page, the waitlist form and analytics",FE,1200,GBP,2027-01-31,Live on our domain;Waitlist emails arrive\nLogo and brand guide,,DS,800,GBP,,Three directions;A guide with the colours`;

export function BulkPost({ fields, currencies, currency }: { fields: { id: string; name: string }[]; currencies: readonly string[]; currency: string }) {
  const [text, setText] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [results, setResults] = useState<BulkResult[] | null>(null);
  const [says, setSays] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const parsed = text ? parseBulk(text, fields, currencies, currency) : null;
  const ready = parsed?.rows.filter((r) => r.input) ?? [];
  const pick = async (f: File | undefined) => { if (!f) return; setResults(null); setSays(null); setName(f.name); setText(await f.text()); };
  const go = () => text && start(async () => {
    const o = await postManyAction(text);
    if (!o.ok) { setSays(o.says); return; }
    setResults(o.results); setText(null);
  });
  return (
    <details className="rounded-[18px] border border-line bg-surface p-4 [&_summary]:cursor-pointer">
      <summary className="text-[14px] font-semibold text-ink">Post many from a spreadsheet <span className="font-normal text-ink-3">· House</span></summary>
      <div className="grid gap-3 pt-3">
        <p className="text-[13px] text-ink-2">A CSV with a row a job, up to {BULK_MAX}. The first line names the columns: {BULK_COLUMNS.join(", ")} (checks separated by &ldquo;;&rdquo;). Each job is posted as if you posted it by hand.{" "}
          <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(SAMPLE)}`} download="pantara-jobs.csv" className="underline font-semibold text-ink">Download a sample</a></p>
        <label className="inline-flex items-center gap-2 text-[13px] font-semibold">
          <input type="file" accept=".csv,text/csv" onChange={(e) => void pick(e.target.files?.[0])} className="text-[13px]" />
        </label>
        {parsed?.error && <p role="alert" className="text-[13px] text-disputed-deep">{parsed.error}</p>}
        {parsed && !parsed.error && (
          <>
            <p className="text-[13px] text-ink">{name}: {parsed.rows.length} row{parsed.rows.length === 1 ? "" : "s"}, {ready.length} ready{parsed.rows.length - ready.length ? `, ${parsed.rows.length - ready.length} to fix` : ""}.</p>
            <ol className="grid gap-1 max-h-[320px] overflow-y-auto">{parsed.rows.map((r: BulkRow) => (
              <li key={r.line} className="flex gap-2 text-[12.5px]"><span className="text-ink-3 tabular-nums w-10 shrink-0">Row {r.line}</span><span className="truncate flex-1">{r.title || "(no title)"}</span>
                {r.input ? <span className="text-verified-deep shrink-0">Ready</span> : <span className="text-disputed-deep">{r.error}</span>}</li>
            ))}</ol>
            <div><button type="button" onClick={go} disabled={busy || !ready.length} className="btn-depth btn-dark h-9 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold disabled:opacity-60">{busy ? "Posting…" : `Post ${ready.length} job${ready.length === 1 ? "" : "s"}`}</button></div>
          </>
        )}
        {says && <p role="alert" className="text-[13px] text-disputed-deep">{says}</p>}
        {results && (
          <div role="status" className="grid gap-1">
            <p className="text-[13px] font-semibold">{results.filter((r) => r.ok).length} posted{results.some((r) => !r.ok) ? `, ${results.filter((r) => !r.ok).length} not` : ""}.</p>
            <ol className="grid gap-1">{results.map((r) => <li key={r.line} className="text-[12.5px]"><span className="text-ink-3 tabular-nums">Row {r.line}</span> · {r.ok && r.href ? <a href={r.href} className="underline">{r.title}</a> : r.title}: <span className={r.ok ? "text-ink-2" : "text-disputed-deep"}>{r.says}</span></li>)}</ol>
          </div>
        )}
      </div>
    </details>
  );
}
