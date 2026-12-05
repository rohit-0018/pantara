"use client";
// What Pantara AI did in the member's Google, open beside the chat: a Doc or Sheet drawn by Pantara from Google's own API (no Google frame:
// Safari and third-party cookie blocking break those), a saved file's piece, or a mail draft in step with its card (owner 2026-12-05).
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { driveViewAction, docForEditAction, writeDocAction } from "@/app/_actions/connectors";
import { toEditor } from "@/modules/connectors/doc-json";
import type { DocBlock, DocRun } from "@/core/ports/google";
import type { DriveView, DocEditView } from "@/modules/connectors/queries";
import { PieceBar, changeBtn } from "./PieceBar";
import { WaitStage } from "./WaitStage";
import { useWorkLive } from "./useWorkLive";
import { svgUrl } from "@/modules/studio/svg-edit";
import { MailCard } from "@/modules/connectors/ui/MailCard";
import { changedBlocks, type GItem } from "@/modules/connectors/ui/driveItems";
import "./drive.css";

// Tiptap loads only when Edit is pressed, so the panel's own bundle stays as it was (owner 2026-12-05)
const DocEditor = dynamic(() => import("./DocEditor"), { ssr: false, loading: () => <WaitStage line="Opening the editor" className="min-h-[240px] p-8" /> });
export const editBtn = "inline-flex items-center gap-1.5 h-11 md:h-9 px-4 rounded-full border border-line text-[12.5px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink transition-[background-color,scale] active:scale-[.97] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
export const pencil = <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" /></svg>;

/** Edit, only once the panel has drawn a Doc Pantara saved for this member. */
export function DocEditButton({ v, opening, onEdit }: { v: DriveView | null; opening?: boolean; onEdit: () => void }) {
  if (!v?.ok || v.kind !== "doc") return null;
  return <button type="button" className={editBtn} onClick={onEdit} disabled={opening}>{pencil}{opening ? "Opening…" : "Edit"}</button>;
}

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
const HEAD = { title: "text-[22px] font-bold leading-tight", subtitle: "text-[15px] text-ink-2", h1: "text-[19px] font-semibold leading-snug mt-2", h2: "text-[16px] font-semibold mt-1.5", h3: "text-[14.5px] font-semibold", h4: "text-[14px] font-semibold", h5: "text-[14px] font-semibold", h6: "text-[14px] font-semibold text-ink-2" } as const;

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
  const [edit, setEdit] = useState<{ key: string; r: DocEditView | null } | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [nth, setNth] = useState(0);
  const dirty = useRef(false);
  const onDirty = useCallback((d: boolean) => { dirty.current = d; }, []);
  const touch = `${item.key}|${item.touch ?? ""}|${nth}`;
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
  const ed = edit?.key === item.key ? edit.r : undefined;
  const editing = ed?.ok && !ed.unsupported ? ed : null;
  const startEdit = async () => {
    setSaved(null); setEdit({ key: item.key, r: null });
    const r = await docForEditAction(item.key).catch((): DocEditView => ({ ok: false, says: "Google did not answer. Try again in a moment." }));
    setEdit({ key: item.key, r });
  };
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const close = () => { if (dirty.current) setLeaving(() => onClose); else onClose(); };
  const form = item.kind === "file" ? "drive" : item.kind;
  const work = item.work ?? (v?.ok && v.kind === "file" ? v.work : null);
  return (
    <section aria-label={`Open: ${item.name}`} className="grid grid-rows-[auto_1fr] gap-3 min-h-0 h-full">
      <PieceBar title={item.kind === "mail" ? item.mail!.subject || item.name : item.name} form={form} onClose={close}>
        {item.kind === "mail" ? <span className="text-[12px] text-ink-3 break-all">From {item.mail!.from}</span> : <>
          <span aria-live="polite" className="flex-1 text-[12.5px] font-semibold text-ink-2">{saved === item.key ? "Saved" : ""}</span>
          {!editing && <DocEditButton v={v} opening={edit?.key === item.key && !edit.r} onEdit={startEdit} />}
          {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer" className={changeBtn}>{OPEN_IN[item.kind]}</a>}
        </>}
      </PieceBar>
      <div className="min-h-0 overflow-auto rounded-[16px] border border-line bg-paper">
        {item.kind === "mail" && <div className="p-4"><MailCard m={item.mail!} bare /></div>}
        {reads && !v && <WaitStage line={`Reading ${item.name} from your Drive`} className="min-h-[240px] p-8" />}
        {v && !v.ok && <p role="alert" className="p-4 text-[13.5px] text-disputed-deep">{v.says}</p>}
        {ed && !editing && <p role="alert" className="m-4 mb-0 rounded-[12px] bg-sunk p-3 text-[13px] text-ink-2">
          {ed.ok ? `This Doc uses ${ed.unsupported} the editor here can't keep. Edit it in Google Docs.` : ed.says} {ed.ok && item.link && <a href={item.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2">Open in Google Docs</a>}
        </p>}
        {editing && <DocEditor name={item.name} content={toEditor(editing.pieces)} save={(json) => writeDocAction(item.key, editing.revision, json).catch(() => ({ ok: false as const, refused: true as const, code: "google", says: "Google did not answer. Your edits are still here: try again in a moment." }))} onDirty={onDirty} leaving={leaving} onKeep={() => setLeaving(null)}
          onCancel={() => setEdit(null)} onSaved={() => { setEdit(null); setSaved(item.key); setNth((n) => n + 1); }} />}
        {!editing && v?.ok && v.kind === "doc" && <DocView blocks={v.blocks} changed={view!.changed} />}
        {v?.ok && v.kind === "sheet" && <SheetTable rows={v.rows} name={item.name} />}
        {item.kind !== "mail" && item.kind !== "doc" && item.kind !== "sheet" && work && <SavedPiece work={work} name={item.name} />}
      </div>
    </section>
  );
}
