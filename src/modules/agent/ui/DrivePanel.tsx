"use client";
// What Pantara AI did in the member's Google, open beside the chat: a Doc or Sheet drawn by Pantara from Google's own API (no Google frame:
// Safari and third-party cookie blocking break those), a saved file's piece, or a mail draft in step with its card (owner 2026-12-05).
import { useEffect, useState } from "react";
import { driveViewAction } from "@/app/_actions/connectors";
import type { DocBlock, DocRun } from "@/core/ports/google";
import type { DriveView } from "@/modules/connectors/queries";
import { PieceBar, changeBtn } from "./PieceBar";
import { WaitStage } from "./WaitStage";
import { useWorkLive } from "./useWorkLive";
import { svgUrl } from "@/modules/studio/svg-edit";
import { MailCard } from "@/modules/connectors/ui/MailCard";
import { changedBlocks, type GItem } from "@/modules/connectors/ui/driveItems";
import "./drive.css";

const OPEN_IN = { doc: "Open in Google Docs", sheet: "Open in Google Sheets", slides: "Open in Google Slides", file: "Open in Drive" } as const;
const plain = (b: DocBlock) => b.runs.map((r) => r.text).join("");
const seen = new Map<string, string[]>(); // each Doc's paragraphs as last drawn, so an edit's passage can be marked
const marks = new Map<string, number[]>();

function Run({ r }: { r: DocRun }) {
  let n: React.ReactNode = r.text;
  if (r.italic) n = <em>{n}</em>;
  if (r.bold) n = <strong className="font-semibold">{n}</strong>;
  return r.link ? <a href={r.link} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline underline-offset-2">{n}</a> : <>{n}</>;
}
const HEAD = { title: "text-[22px] font-bold leading-tight", h1: "text-[19px] font-semibold leading-snug mt-2", h2: "text-[16px] font-semibold mt-1.5", h3: "text-[14.5px] font-semibold" } as const;

/** A Doc's blocks in the app's own type: headings, paragraphs, lists, bold, italic, links; `changed` marks blocks by index. */
export function DocView({ blocks, changed = [] }: { blocks: DocBlock[]; changed?: number[] }) {
  const mark = (i: number) => (changed.includes(i) ? "doc-changed" : undefined);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]!;
    if (b.list) {
      const start = i; const items: React.ReactNode[] = [];
      while (i < blocks.length && blocks[i]!.list?.ordered === b.list.ordered) { const x = blocks[i]!; items.push(<li key={i} className={mark(i)} style={{ marginInlineStart: `${x.list!.level * 1.25}rem` }}>{x.runs.map((r, k) => <Run key={k} r={r} />)}</li>); i++; }
      i--;
      const L = b.list.ordered ? "ol" : "ul";
      out.push(<L key={`l${start}`} className={`grid gap-1 pl-5 ${b.list.ordered ? "list-decimal" : "list-disc"}`}>{items}</L>);
      continue;
    }
    if (!b.runs.length) continue;
    const kids = b.runs.map((r, k) => <Run key={k} r={r} />);
    out.push(b.style === "p" ? <p key={i} className={mark(i)}>{kids}</p> : b.style === "title" || b.style === "h1" ? <h3 key={i} className={`${HEAD[b.style]} ${mark(i) ?? ""}`}>{kids}</h3> : <h4 key={i} className={`${HEAD[b.style]} ${mark(i) ?? ""}`}>{kids}</h4>);
  }
  return <article className="grid gap-3 p-5 md:p-6 text-[14px] leading-[1.65] text-ink break-words">{out}</article>;
}

/** A Sheet's first tab as a table; its first row is the head. */
export function SheetTable({ rows, name }: { rows: string[][]; name: string }) {
  if (!rows.length) return <p className="p-4 text-[13px] text-ink-2">This Sheet is empty.</p>;
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => Array.from({ length: width }, (_, i) => r[i] ?? "");
  const [head, ...body] = rows;
  return (
    <div className="overflow-auto">
      <table className="min-w-full text-[12.5px] tabular-nums border-collapse">
        <caption className="sr-only">{name}</caption>
        <thead><tr>{pad(head!).map((c, i) => <th key={i} scope="col" className="sticky top-0 bg-sunk text-left font-semibold text-ink px-3 py-2 border-b border-line whitespace-nowrap">{c}</th>)}</tr></thead>
        <tbody>{body.map((r, j) => <tr key={j} className="even:bg-sunk/40">{pad(r).map((c, i) => <td key={i} className="px-3 py-1.5 border-b border-line-2 text-ink-2 whitespace-nowrap">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function SavedPiece({ work, name }: { work: string; name: string }) {
  const { w } = useWorkLive(work, true);
  if (!w) return <WaitStage line="Opening the piece" className="min-h-[240px] p-8" />;
  /* eslint-disable @next/next/no-img-element -- the sanitised drawing as a data URL, or the company's own stored picture at /f/ */
  if (w.form === "visual" && w.svg) return <img src={svgUrl(w.svg)} alt={name} className="block w-full h-auto bg-white p-4" />;
  if (w.form === "picture" && w.preview) return <img src={w.preview} alt={name} className="block w-full h-auto" />;
  /* eslint-enable @next/next/no-img-element */
  if (w.form === "site" && w.preview) return <iframe sandbox="" src={`${w.preview}?still=1`} title={`Preview: ${name}`} referrerPolicy="no-referrer" className="block w-full h-full min-h-[60dvh] bg-white" />;
  return <p className="p-4 text-[13px] text-ink-2">{w.excerpt ?? "Saved to your Drive."}</p>;
}

export function DrivePanel({ item, onClose }: { item: GItem; onClose: () => void }) {
  const [view, setView] = useState<{ touch: string; v: DriveView; changed: number[] } | null>(null);
  const touch = `${item.key}|${item.touch ?? ""}`;
  const reads = item.kind === "doc" || item.kind === "sheet" || (item.kind !== "mail" && !item.work);
  useEffect(() => {
    if (!reads) return;
    let live = true;
    void driveViewAction(item.key).catch(() => ({ ok: false as const, says: "Google did not answer. Try again in a moment." })).then((v) => {
      if (!live) return;
      let changed: number[] = [];
      if (v.ok && v.kind === "doc") {
        const now = v.blocks.map(plain); const was = seen.get(item.key);
        if (was && was.join("\n") !== now.join("\n")) marks.set(item.key, changedBlocks(was, now));
        else if (!was) marks.delete(item.key);
        changed = marks.get(item.key) ?? []; seen.set(item.key, now);
      }
      setView({ touch, v, changed });
    });
    return () => { live = false; };
  }, [touch, reads, item.key]);
  const v = view?.touch === touch ? view.v : null;
  const form = item.kind === "file" ? "drive" : item.kind;
  const work = item.work ?? (v?.ok && v.kind === "file" ? v.work : null);
  return (
    <section aria-label={`Open: ${item.name}`} className="grid grid-rows-[auto_1fr] gap-3 min-h-0 h-full">
      <PieceBar title={item.kind === "mail" ? item.mail!.subject || item.name : item.name} form={form} onClose={onClose}>
        {item.kind === "mail" ? <span className="text-[12px] text-ink-3 break-all">From {item.mail!.from}</span> : <>
          <span className="flex-1" />
          {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer" className={changeBtn}>{OPEN_IN[item.kind]}</a>}
        </>}
      </PieceBar>
      <div className="min-h-0 overflow-auto rounded-[16px] border border-line bg-paper">
        {item.kind === "mail" && <div className="p-4"><MailCard m={item.mail!} bare /></div>}
        {reads && !v && <WaitStage line={`Reading ${item.name} from your Drive`} className="min-h-[240px] p-8" />}
        {v && !v.ok && <p role="alert" className="p-4 text-[13.5px] text-disputed-deep">{v.says}</p>}
        {v?.ok && v.kind === "doc" && <DocView blocks={v.blocks} changed={view!.changed} />}
        {v?.ok && v.kind === "sheet" && <SheetTable rows={v.rows} name={item.name} />}
        {item.kind !== "mail" && item.kind !== "doc" && item.kind !== "sheet" && work && <SavedPiece work={work} name={item.name} />}
      </div>
    </section>
  );
}
