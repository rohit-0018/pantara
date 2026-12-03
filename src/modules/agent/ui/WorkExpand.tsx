"use client";
// A finished piece opened over the chat, as an image opens on Twitter; a site keeps AiSite's sandbox (client chat 2026-12-02, Kirill).
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Prose } from "@/modules/assistant/ui/Prose";
import { Icon } from "@/ui/icons";
import { svgUrl, blackWhite, onDark } from "@/modules/studio/svg-edit";
import type { WorkLive } from "@/modules/studio/ai-queries";
import { useWorkLive } from "./useWorkLive";
import { DirectionRows } from "./WorkDirections";
import { SITE_SANDBOX } from "@/core/engine/sandbox";

const noop = () => () => {};
const pill = "btn-depth tap-44 inline-flex items-center gap-1.5 h-11 md:h-9 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function WorkExpand({ w, onClose, onBeside, onChange }: { w: WorkLive; onClose: () => void; /** absent when it is already beside the chat */ onBeside?: () => void; onChange: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null);
  const [whole, setWhole] = useState(false);
  const canWhole = useSyncExternalStore(noop, () => !!document.fullscreenEnabled, () => false); // an iPhone has no element full screen: the sheet already fills it
  useEffect(() => {
    const on = () => setWhole(!!stage.current && document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  // the site's own area goes full screen: an open modal dialog may not itself (QA 2026-12-03: the click did nothing)
  const toggleWhole = () => void (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen())?.catch(() => {});
  const { w: full } = useWorkLive(w.id, true); // the whole text, not the excerpt the chat shows
  const text = full?.excerpt ?? w.excerpt;
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) d.showModal(); // Strict Mode runs this twice
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.animate([{ opacity: 0, transform: "translateY(16px) scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.16,1,.3,1)" });
    }
    return () => { document.body.style.overflow = was; };
  }, []);
  const shut = () => ref.current?.close();

  return (
    <dialog ref={ref} aria-label={w.title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}
      className="fixed inset-0 m-auto size-full max-w-none max-h-none p-0 bg-paper text-ink backdrop:bg-ink/70 open:grid grid-rows-[auto_minmax(0,1fr)] md:size-auto md:w-[min(1100px,94vw)] md:h-[min(860px,92dvh)] md:rounded-[22px] md:border md:border-line overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-line" style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}>
        <b className="mr-auto min-w-0 truncate text-[14px] font-semibold">{w.title}</b>
        {w.form === "site" && canWhole && <button type="button" onClick={toggleWhole} aria-label={whole ? "Leave full screen" : "Full screen"} className="md:order-last tap-44 grid place-items-center size-11 rounded-full hover:bg-sunk text-ink-2 focus-visible:outline-2 focus-visible:outline-ink"><Icon name={whole ? "shrink" : "expand"} size={16} /></button>}
        <button type="button" onClick={shut} aria-label="Close" className="md:order-last tap-44 grid place-items-center size-11 rounded-full hover:bg-sunk text-ink-2 focus-visible:outline-2 focus-visible:outline-ink"><Icon name="x" size={16} /></button>
        {onBeside && <button type="button" className={pill} onClick={() => { onBeside(); shut(); }}>Open beside the chat</button>}
        <button type="button" className={pill} onClick={() => { onChange(); shut(); }}>Change it</button>
        <a href={w.download} download className={pill}>{w.file ? `Download .${w.file}` : "Download"}</a>
      </div>
      <div ref={stage} className="relative min-h-0 overflow-auto bg-paper">
        {whole && <button type="button" onClick={toggleWhole} aria-label="Leave full screen" className="absolute top-3 right-3 z-10 tap-44 grid place-items-center size-11 rounded-full shadow-[0_0_0_1px_rgba(255,255,255,.35),0_6px_18px_rgba(0,0,0,.35)] focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: "rgba(17,17,20,.82)", color: "#fff" }}><Icon name="shrink" size={16} /></button>}
        {/* live in the modal, one at a time: scripts only, an opaque origin with no Pantara cookies (Rohit 2026-12-02: client side only) */}
        {w.form === "site" && w.preview && <iframe sandbox={SITE_SANDBOX} src={w.preview} title={`Website: ${w.title}`} referrerPolicy="no-referrer" className="block w-full h-full min-h-[60dvh] bg-white" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- the company's own stored picture, served at /f/ */}
        {w.form === "picture" && w.preview && <img src={w.preview} alt={w.title} className="block w-full h-full object-contain bg-sunk" />}
        {w.form === "visual" && w.svg && w.concepts.length > 0 && <DirectionRows w={w} />}
        {w.form === "visual" && w.svg && w.concepts.length === 0 && (
          <div className="grid gap-4 p-4 md:p-6 md:grid-cols-3">
            {([["Colour", w.svg, "bg-white"], ["Black and white", blackWhite(w.svg), "bg-white"], ["On dark", onDark(w.svg), "bg-[#16121a]"]] as const).map(([label, svg, ground]) => (
              <figure key={label} className="grid gap-1.5 m-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing */}
                <img src={svgUrl(svg)} alt={`${w.title}, ${label.toLowerCase()}`} className={`w-full aspect-square object-contain rounded-[14px] border border-line-2 p-3 ${ground}`} />
                <figcaption className="text-[12px] text-ink-3 text-center">{label}</figcaption>
              </figure>
            ))}
          </div>
        )}
        {w.form === "text" && text && <div className="mx-auto max-w-[720px] p-5 md:p-8 text-[14.5px] leading-[1.65]"><Prose text={text} /></div>}
      </div>
    </dialog>
  );
}
