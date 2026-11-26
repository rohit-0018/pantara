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

const tab = (on: boolean) => `h-8 px-3 rounded-full text-[12px] font-semibold ${on ? "bg-ink text-paper" : "text-ink-2 hover:bg-sunk"}`;
const btn = "inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-line text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function WorkPanel({ workId, onClose }: { workId: string; onClose: () => void }) {
  const [pick, setPick] = useState<{ of: string; id: string } | null>(null);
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
            <button type="button" className={btn} onClick={change}>Change it</button>
            <a href={w.download} download className={btn}>{w.file ? `Download .${w.file}` : "Download"}</a>
            {w.file && <a href={`${w.download}?as=md`} download className={btn}>Text</a>}
            <Link href={w.href} className={btn}>Full page <Icon name="arrow" size={12} /></Link>
          </div>
        )}
      </header>
      <div className="min-h-0 overflow-auto rounded-[16px] border border-line bg-paper">
        {gone && <p className="p-4 text-[13px] text-ink-2">This piece can no longer be read here.</p>}
        {!gone && !w && <p className="p-4 text-[12.5px] text-ink-3 inline-flex items-center gap-2"><Mark size={14} className="mark-think" />Opening…</p>}
        {/* being made, nothing to show yet: the mark thinking in the middle with a ring turning round it, the title and how far it is under
            it (user 2026-11-26: "something in the middle with a loader, nice animation"); a draft shows itself as it is written instead */}
        {w?.state === "running" && !w.draft && (
          <div role="status" className="h-full min-h-[320px] grid place-items-center content-center gap-5 p-8 text-center">
            <span aria-hidden className="relative grid place-items-center size-[120px]">
              <svg viewBox="0 0 120 120" className="absolute inset-0 size-full motion-safe:animate-[spin_2.4s_linear_infinite]">
                <circle cx="60" cy="60" r="56" fill="none" stroke="var(--color-line)" strokeWidth="3" />
                <circle cx="60" cy="60" r="56" fill="none" stroke="var(--color-brand)" strokeWidth="3" strokeLinecap="round" strokeDasharray="70 282" />
              </svg>
              <Mark size={68} className="mark-think" />
            </span>
            <div className="grid gap-3 justify-items-center w-full max-w-[300px]">
              <b className="text-[15px] font-semibold text-ink [text-wrap:balance]">Making {w.title}</b>
              <div className="grid gap-2 w-full"><Progress w={w} now={now} /></div>
            </div>
          </div>
        )}
        {w?.state === "running" && w.draft && <div className="p-4 flex items-center gap-2 text-[13.5px] font-semibold text-ink"><Mark size={16} className="mark-think" />Writing {w.title}</div>}
        {w?.state === "running" && w.draft && w.form === "site" && <iframe sandbox="" srcDoc={w.draft} title={`Being written: ${w.title}`} className="block w-full h-full min-h-[70dvh] bg-white" />}
        {w?.state === "running" && w.draft && w.form === "text" && <div className="px-5 pb-5 text-[14px] leading-[1.65] text-ink"><Prose text={w.draft} /></div>}
        {w?.state === "failed" && <p className="p-4 text-[13.5px] text-disputed-deep">{w.error}</p>}
        {w?.state === "done" && view === "code" && w.form !== "text" && w.form !== "picture" && <pre className="p-4 text-[11.5px] leading-[1.55] font-mono text-ink whitespace-pre-wrap break-all">{source ?? "Loading the code…"}</pre>}
        {w?.state === "done" && view === "preview" && w.form === "site" && w.preview && <iframe sandbox="" src={w.preview} title={`Preview: ${w.title}`} referrerPolicy="no-referrer" className="block w-full h-full min-h-[70dvh] bg-white" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing, as AiDrawing shows it */}
        {w?.state === "done" && view === "preview" && w.form === "visual" && w.svg && <img src={svgUrl(w.svg)} alt={w.title} className="block w-full h-auto bg-white p-4" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- the company's own stored picture, served at /f/ */}
        {w?.state === "done" && w.form === "picture" && w.preview && <img src={w.preview} alt={w.title} className="block w-full h-auto" />}
        {w?.state === "done" && w.form === "text" && w.excerpt && <div className="p-5 text-[14px] leading-[1.65] text-ink"><Prose text={w.excerpt} /></div>}
      </div>
    </section>
  );
}
