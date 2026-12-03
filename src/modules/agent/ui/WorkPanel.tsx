"use client";
// A piece Pantara AI makes, open beside the chat as Claude opens what it makes: preview or code, change, download (client call 2026-11-24, 01:40:28).
import { useEffect, useState } from "react";
import Link from "next/link";
import { Prose } from "@/modules/assistant/ui/Prose";
import { Mark } from "@/ui/Mark";
import { Icon } from "@/ui/icons";
import { svgUrl } from "@/modules/studio/svg-edit";
import { STUDIO_SAY } from "./AskAbout";
import { useWorkLive, Progress } from "./useWorkLive";
import { DirectionRows } from "./WorkDirections";
import { WaitStage } from "./WaitStage";
import { WorkExpand } from "./WorkExpand";
import { draftNote } from "@/core/engine/draft-note";
import { SITE_SANDBOX } from "@/core/engine/sandbox";

const tab = (on: boolean) => `h-8 px-3 rounded-full text-[12px] font-semibold ${on ? "bg-ink text-paper" : "text-ink-2 hover:bg-sunk"}`;
const btn = "inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-line text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function WorkPanel({ workId, onClose }: { workId: string; onClose: () => void }) {
  const [pick, setPick] = useState<{ of: string; id: string } | null>(null);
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
  const change = () => w && window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: `Change "${w.title}": ` }));
  return (
    <section aria-label={w ? `Open: ${w.title}` : "The piece"} className="grid grid-rows-[auto_1fr] gap-3 min-h-0 h-full">
      <header className="grid gap-2">
        <div className="flex items-start gap-2">
          <div className="grid gap-0.5 min-w-0 flex-1">
            <h2 className="text-[15px] font-semibold text-ink break-words">{w?.title ?? "Pantara AI's piece"}</h2>
            <span className="text-[11.5px] text-ink-3">made by Pantara AI{w?.state === "running" ? " · being made" : ""}</span>
            {w?.state === "done" && draftNote(w.form) && <span className="text-[12px] text-ink-2 leading-[1.45]">{draftNote(w.form)}</span>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close the piece" className="shrink-0 w-9 h-9 grid place-items-center rounded-full hover:bg-sunk text-ink-2"><Icon name="x" size={16} /></button>
        </div>
        {w?.state === "done" && (
          <div className="flex flex-wrap items-center gap-1.5">
            {w.form !== "text" && w.form !== "picture" && <div role="tablist" aria-label="Show" className="inline-flex gap-1 rounded-full bg-sunk p-0.5">
              <button type="button" role="tab" aria-selected={view === "preview"} className={tab(view === "preview")} onClick={() => setView("preview")}>Preview</button>
              <button type="button" role="tab" aria-selected={view === "code"} className={tab(view === "code")} onClick={() => setView("code")}>Code</button>
            </div>}
            {vs.length > 1 && at >= 0 && <div className="inline-flex items-center gap-0.5" aria-label="Versions">
              <button type="button" onClick={() => step(-1)} disabled={at === 0} aria-label="Earlier version" className="w-8 h-8 grid place-items-center rounded-full text-ink-2 hover:bg-sunk disabled:opacity-35 disabled:hover:bg-transparent"><Icon name="arrow" size={12} className="rotate-180" /></button>
              <span className="text-[12px] font-mono text-ink-2 tabular-nums" aria-live="polite">{at + 1} of {vs.length}</span>
              <button type="button" onClick={() => step(1)} disabled={at === vs.length - 1} aria-label="Later version" className="w-8 h-8 grid place-items-center rounded-full text-ink-2 hover:bg-sunk disabled:opacity-35 disabled:hover:bg-transparent"><Icon name="arrow" size={12} /></button>
            </div>}
            <span className="flex-1" />
            {w.form === "site" && w.preview && <button type="button" className={btn} onClick={() => setExpanded(true)}>Open <Icon name="open" size={12} /></button>}
            <button type="button" className={btn} onClick={change}>Change it</button>
            <a href={w.download} download className={btn}>{w.file ? `Download .${w.file}` : "Download"}</a>
            {w.file && <a href={`${w.download}?as=md`} download className={btn}>Text</a>}
            <Link href={w.href} className={btn}>Full page <Icon name="arrow" size={12} /></Link>
          </div>
        )}
      </header>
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
        {w?.state === "failed" && <p className="p-4 text-[13.5px] text-disputed-deep">{w.error}</p>}
        {w?.state === "done" && view === "code" && w.form !== "text" && w.form !== "picture" && <pre className="p-4 text-[11.5px] leading-[1.55] font-mono text-ink whitespace-pre-wrap break-all">{source ?? "Loading the code…"}</pre>}
        {w?.state === "done" && view === "preview" && w.form === "site" && w.preview && !expanded && <iframe sandbox={SITE_SANDBOX} src={w.preview} title={`Website: ${w.title}`} referrerPolicy="no-referrer" className="block w-full h-full min-h-[70dvh] bg-white" />}
        {w?.state === "done" && view === "preview" && w.form === "visual" && w.svg && w.concepts.length > 0 && <DirectionRows w={w} />}
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing, as AiDrawing shows it */}
        {w?.state === "done" && view === "preview" && w.form === "visual" && w.svg && w.concepts.length === 0 && <img src={svgUrl(w.svg)} alt={w.title} className="block w-full h-auto bg-white p-4" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- the company's own stored picture, served at /f/ */}
        {w?.state === "done" && w.form === "picture" && w.preview && <img src={w.preview} alt={w.title} className="block w-full h-auto" />}
        {w?.state === "done" && w.form === "text" && w.excerpt && <div className="p-5 text-[14px] leading-[1.65] text-ink"><Prose text={w.excerpt} /></div>}
      </div>
      {/* one live site at a time: the panel's frame steps aside while the modal shows it (owner 2026-12-03) */}
      {expanded && w && <WorkExpand w={w} onClose={() => setExpanded(false)} onChange={change} />}
    </section>
  );
}
