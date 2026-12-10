"use client";
// A piece Pantara AI makes, open beside the chat as Claude opens what it makes: preview or code, change, download (client call 2026-11-24, 01:40:28).
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { JSONContent } from "@tiptap/react";
import { Prose } from "@/modules/assistant/ui/Prose";
import { Mark } from "@/ui/Mark";
import { Icon } from "@/ui/icons";
import { svgUrl } from "@/modules/studio/svg-edit";
import { STUDIO_SAY } from "./AskAbout";
import { useWorkLive, Progress } from "./useWorkLive";
import { DirectionRows } from "./WorkDirections";
import { PieceBar, PieceIcon, pieceIcon, changeBtn, editBtn, pencil } from "./PieceBar";
import { WaitStage } from "./WaitStage";
import { TryAgain } from "./WorkPart";
import { WorkExpand } from "./WorkExpand";
import { draftNote } from "@/core/engine/draft-note";
import { SITE_SANDBOX } from "@/core/engine/sandbox";
import { mdToEditor } from "@/modules/studio/piece-text";
import { editPieceAction, pieceDocCopyAction, type PieceDocCopy, type DriveSaid } from "@/app/_actions/piece-edit";
import { DownloadMenu } from "./DownloadMenu";

const DocEditor = dynamic(() => import("./DocEditor"), { ssr: false, loading: () => <WaitStage line="Opening the editor" className="min-h-[240px] p-8" /> });

const tab = (on: boolean) => `h-8 px-3 rounded-full text-[12px] font-semibold ${on ? "bg-ink text-paper" : "text-ink-2 hover:bg-sunk"}`;

const NO_COPY: PieceDocCopy = { name: "", link: "", revision: null, says: "Could not check for a Google Doc copy of this piece. If it has one, update it in Google Docs." };
const EDIT_MAX = 200_000; // the panel's read stops here, as studio.editPiece's MAX_BODY (review 2026-12-05)
type Copy = { of: string; c: PieceDocCopy | null; sync: boolean };

export function WorkPanel({ workId, newest, onClose: close, onDirty: tell, swap, onStay }: { workId: string; /** open at the piece's newest version */ newest?: boolean; onClose: () => void;
  /** the Studio swaps panels: it hears of unsaved edits, and `swap` asks to leave while there are some */ onDirty?: (d: boolean) => void; swap?: (() => void) | null; onStay?: () => void }) {
  const [pick, setPick] = useState<{ of: string; id: string } | null>(null);
  const [editing, setEditing] = useState<{ id: string; head: string; content: JSONContent } | null>(null);
  const [saved, setSaved] = useState<{ id: string; says: string; drive?: DriveSaid } | null>(null);
  const [copy, setCopy] = useState<Copy | null>(null);
  const [looking, setLooking] = useState<Promise<Copy> | null>(null);
  const dirty = useRef(false);
  const onDirty = useCallback((d: boolean) => { dirty.current = d; tell?.(d); }, [tell]);
  useEffect(() => () => tell?.(false), [tell]);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const onClose = () => { if (dirty.current) setLeaving(() => close); else close(); };
  const [expanded, setExpanded] = useState(false);
  const shown = pick?.of === workId ? pick.id : workId;
  const { w, gone, now } = useWorkLive(shown, true);
  const [view, setView] = useState<"preview" | "code">("preview");
  const [code, setCode] = useState<{ page: string; text: string } | null>(null);
  const page = w?.state === "done" && w.form === "site" ? w.preview : null;
  useEffect(() => {
    if (view !== "code" || !page || code?.page === page) return;
    let live = true;
    fetch(page, { cache: "no-store" }).then((r) => (r.ok ? r.text() : "")).then((t) => { if (live) setCode({ page, text: t }); }).catch(() => { if (live) setCode({ page, text: "" }); });
    return () => { live = false; };
  }, [view, page, code]);

  const source = w?.form === "visual" ? w.svg : code?.page === page ? code.text : null;
  const vs = w?.versions ?? [];
  const at = vs.findIndex((v) => v.id === w?.id);
  const step = (d: number) => { const v = vs[at + d]; if (v) setPick({ of: workId, id: v.id }); };
  // a hand edit adds a version no turn names: a piece opened by the member shows it (review 2026-12-05)
  if (newest && !pick && w?.id === workId && vs.length && vs.at(-1)!.id !== workId) setPick({ of: workId, id: vs.at(-1)!.id });
  const change = () => w && window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: `Change "${w.title}": ` }));
  const edit = w?.state === "done" && w.form === "text" && w.excerpt && w.excerpt.length < EDIT_MAX ? () => {
    const id = w.id;
    setSaved(null); setCopy(null); setEditing({ id, head: vs.at(-1)?.id ?? id, content: mdToEditor(w.excerpt!) as JSONContent });
    const found = pieceDocCopyAction(id).then((c): Copy => ({ of: id, c, sync: true }), (): Copy => ({ of: id, c: NO_COPY, sync: false }));
    setLooking(found); void found.then(setCopy);
  } : undefined;
  // Save pressed before the copy is found waits for it, so the Doc is never skipped unsaid (review 2026-12-05)
  const save = async (id: string, head: string, json: string) => {
    const k = copy?.of === id ? copy : await looking;
    return editPieceAction(id, json, k?.of === id && k.sync && k.c?.revision ? k.c.revision : null, head);
  };
  const open = editing?.id === w?.id ? editing : null;
  return (
    <section aria-label={w ? `Open: ${w.title}` : "The piece"} className="grid grid-rows-[auto_1fr] gap-3 min-h-0 h-full">
      <PieceBar title={w?.title ?? "Pantara AI's piece"} form={w?.form ?? "text"} running={w?.state === "running"} onClose={onClose}
        version={vs.length > 1 && at >= 0 ? `${at + 1} of ${vs.length}` : undefined} project={w?.project ? { code: w.project, href: w.href } : null}
        note={w?.state === "done" ? draftNote(w.form) : null}>
        {w?.state === "done" && <>
          {w.form !== "text" && w.form !== "picture" && <div role="tablist" aria-label="Show" className="inline-flex gap-1 rounded-full bg-sunk p-0.5">
            <button type="button" role="tab" aria-selected={view === "preview"} className={tab(view === "preview")} onClick={() => setView("preview")}>Preview</button>
            <button type="button" role="tab" aria-selected={view === "code"} className={tab(view === "code")} onClick={() => setView("code")}>Code</button>
          </div>}
          {vs.length > 1 && at >= 0 && !open && <div className="inline-flex items-center" aria-label="Versions">
            <button type="button" onClick={() => step(-1)} disabled={at === 0} aria-label="Earlier version" className={`${pieceIcon} disabled:opacity-35 disabled:hover:bg-transparent`}><Icon name="chevron" size={14} className="rotate-180" /></button>
            <button type="button" onClick={() => step(1)} disabled={at === vs.length - 1} aria-label="Later version" className={`${pieceIcon} disabled:opacity-35 disabled:hover:bg-transparent`}><Icon name="chevron" size={14} /></button>
          </div>}
          <span className="flex-1" />
          <PieceIcon icon="expand" label="Full screen" onClick={() => setExpanded(true)} />
          <DownloadMenu w={w} />
          {edit && !open && <button type="button" className={editBtn} onClick={edit}>{pencil}Edit</button>}
          <button type="button" className={changeBtn} onClick={change}>Change it</button>
        </>}
      </PieceBar>
      <div className="min-h-0 overflow-auto rounded-[16px] border border-line bg-paper">
        {gone && <p className="p-4 text-[13px] text-ink-2">This piece can no longer be read here.</p>}
        {/* being opened, then being made with nothing to show yet: the wait in the middle, the mark thinking in a turning ring, one bold line
            and how far it is under it (user 2026-11-26: "something in the middle with a loader, nice animation"; client call 2026-11-26, 17:32);
            a draft shows itself as it is written instead */}
        {!gone && !w && <WaitStage line="Opening the piece" size="lg" className="h-full min-h-[320px] p-8" />}
        {w?.state === "running" && !w.draft && (
          <WaitStage line={`Making ${w.title}`} size="lg" className="h-full min-h-[320px] p-8">
            <div className="grid gap-2 w-full max-w-[300px]"><Progress w={w} now={now} /></div>
          </WaitStage>
        )}
        {w?.state === "running" && w.draft && <div className="p-4 flex items-center gap-2 text-[13.5px] font-semibold text-ink"><Mark size={16} className="mark-think" />Writing {w.title}</div>}
        {w?.state === "running" && w.draft && w.form === "site" && <iframe sandbox="" srcDoc={w.draft} title={`Being written: ${w.title}`} className="block w-full h-full min-h-[70dvh] bg-white" />}
        {w?.state === "running" && w.draft && w.form === "text" && <div className="px-5 pb-5 text-[14px] leading-[1.65] text-ink"><Prose text={w.draft} /></div>}
        {w?.state === "failed" && <div className="p-4 grid gap-3 justify-items-start"><p role="status" className="text-[13.5px] text-disputed-deep">{w.error}</p><TryAgain w={w} /></div>}
        {w?.state === "done" && view === "code" && w.form !== "text" && w.form !== "picture" && <pre className="p-4 text-[11.5px] leading-[1.55] font-mono text-ink whitespace-pre-wrap break-all">{source ?? "Loading the code…"}</pre>}
        {w?.state === "done" && view === "preview" && w.form === "site" && w.preview && !expanded && <iframe sandbox={SITE_SANDBOX} src={w.preview} title={`Website: ${w.title}`} referrerPolicy="no-referrer" className="block w-full h-full min-h-[70dvh] bg-white" />}
        {w?.state === "done" && view === "preview" && w.form === "visual" && w.svg && w.concepts.length > 0 && <DirectionRows w={w} />}
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing, as AiDrawing shows it */}
        {w?.state === "done" && view === "preview" && w.form === "visual" && w.svg && w.concepts.length === 0 && <img src={svgUrl(w.svg)} alt={w.title} className="block w-full h-auto bg-white p-4" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- the company's own stored picture, served at /f/ */}
        {w?.state === "done" && w.form === "picture" && w.preview && <img src={w.preview} alt={w.title} className="block w-full h-auto" />}
        {w && open && <DocEditor name={w.title} content={open.content} save={(json) => save(w.id, open.head, json)}
          aside={copy?.of === w.id && copy.c && <DocCopy c={copy.c} sync={copy.sync} onSync={(sync) => setCopy({ ...copy, sync })} />} onDirty={onDirty} leaving={leaving ?? swap} onKeep={() => { setLeaving(null); onStay?.(); }}
          onCancel={(note) => { setEditing(null); if (note) setSaved({ id: w.id, says: note }); }}
          onSaved={(r) => { const next = (r.shows as { workId?: string } | undefined)?.workId; setEditing(null); if (next) { setSaved({ id: next, says: `${r.says} The version before it is under the arrows.`, drive: (r.shows as { drive?: DriveSaid }).drive }); setPick({ of: workId, id: next }); } }} />}
        {w && !open && saved?.id === w.id && <div role="status" className="mx-5 mt-4 grid gap-1 rounded-[12px] bg-sunk px-3 py-2 text-[13px] text-ink-2">
          <p>{saved.says}</p>
          {saved.drive && <p className={saved.drive.ok ? "" : "font-semibold text-disputed-deep"}>{saved.drive.says} {saved.drive.link && <a href={saved.drive.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2">Open the Google Doc</a>}</p>}
        </div>}
        {w?.state === "done" && w.form === "text" && w.excerpt && !open && <div className="p-5 text-[14px] leading-[1.65] text-ink"><Prose text={w.excerpt} /></div>}
      </div>
      {/* one live site at a time: the panel's frame steps aside while the modal shows it (owner 2026-12-03) */}
      {expanded && w && <WorkExpand w={w} onClose={() => setExpanded(false)} onChange={change} onEdit={open ? undefined : edit} />}
    </section>
  );
}

/** The piece's Google Doc copy beside Save: kept in step by default, or why it cannot be. */
function DocCopy({ c, sync, onSync }: { c: PieceDocCopy; sync: boolean; onSync: (s: boolean) => void }) {
  const open = c.link && <a href={c.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2">{c.name}</a>;
  if (c.revision === null) return <p className="text-[12.5px] text-ink-3">{c.says} {open}</p>;
  return (
    <label className="flex min-h-11 md:min-h-0 items-center gap-2 text-[12.5px] text-ink-2 cursor-pointer">
      <input type="checkbox" checked={sync} onChange={(e) => onSync(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />
      <span>Also update the Google Doc in your Drive: {open}</span>
    </label>
  );
}
