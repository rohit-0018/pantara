"use client";
// A picture sent in a conversation, shown as itself and opened in place (user 2026-11-27: "why is the attachment not displayed as the pic
// thumbnail", "when clicked on it there's no zoom"): the thumbnail is a button; pressed, the picture fills a dimmed screen over the page.
// A press on it, + and −, or a wheel turn with Ctrl / ⌘ zoom it (1x to 4x, towards the pointer); zoomed, it drags. Esc, the × or a press
// outside close it. The original opens in a tab or downloads. /f/ checks who may see it on every request.
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/ui/icons";

const MIN = 1, MAX = 4;
const clamp = (z: number) => Math.min(MAX, Math.max(MIN, Math.round(z * 100) / 100));

export function PictureView({ src, alt, className }: { src: string; alt: string; /** the thumbnail's frame */ className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(1);
  const [at, setAt] = useState({ x: 50, y: 50 }); // the zoom's origin, in % of the picture
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);

  const open = () => { setZoom(1); setPan({ x: 0, y: 0 }); dialog.current?.showModal(); };
  const close = () => dialog.current?.close();
  const towards = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };
  const by = (d: number) => setZoom((z) => { const n = clamp(z + d); if (n === 1) setPan({ x: 0, y: 0 }); return n; });

  // keys while open: + and − zoom, 0 back to fit (Esc is the dialog's own)
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const key = (e: KeyboardEvent) => {
      if (!d.open) return;
      if (e.key === "+" || e.key === "=") { e.preventDefault(); by(0.5); }
      else if (e.key === "-") { e.preventDefault(); by(-0.5); }
      else if (e.key === "0") { e.preventDefault(); setZoom(1); setPan({ x: 0, y: 0 }); }
    };
    d.addEventListener("keydown", key);
    return () => d.removeEventListener("keydown", key);
  }, []);

  const tool = "grid place-items-center size-10 rounded-full bg-white/12 text-white hover:bg-white/22 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40 disabled:hover:bg-white/12";
  return (
    <>
      <button type="button" onClick={open} title="Open the picture" aria-haspopup="dialog" className={className}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the company's own stored file, served at /f/ to those who may see it */}
        <img src={src} alt={alt} loading="lazy" className="block max-w-[320px] max-h-[320px] min-h-[96px] min-w-[120px] w-auto h-auto object-cover" />
      </button>
      <dialog ref={dialog} aria-label={alt} onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        className="pic-view fixed inset-0 m-0 size-full max-w-none max-h-none p-0 bg-transparent backdrop:bg-[rgba(10,6,18,.86)] open:grid grid-rows-[auto_minmax(0,1fr)] text-white">
        <div className="flex items-center justify-end gap-2 p-3 md:p-4" onClick={(e) => e.stopPropagation()}>
          <span className="mr-auto pl-1 text-[13px] text-white/70 tabular-nums" aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => by(-0.5)} disabled={zoom <= MIN} aria-label="Zoom out" className={tool}><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M5 12h14" /></svg></button>
          <button type="button" onClick={() => by(0.5)} disabled={zoom >= MAX} aria-label="Zoom in" className={tool}><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></button>
          <a href={src} target="_blank" rel="noopener" aria-label="Open the original in a new tab" className={tool}><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg></a>
          <a href={src} download aria-label="Download the picture" className={tool}><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" /></svg></a>
          <button type="button" onClick={close} aria-label="Close the picture" className={tool}><Icon name="x" size={16} /></button>
        </div>
        <div className="relative min-h-0 overflow-hidden grid place-items-center p-4 md:p-8" onClick={(e) => { if (e.target === e.currentTarget) close(); }}
          onWheel={(e) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); by(e.deltaY < 0 ? 0.25 : -0.25); }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
          <img src={src} alt={alt} draggable={false}
            onPointerDown={(e) => { if (zoom === 1) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false }; }}
            onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true; setPan({ x: d.px + dx / zoom, y: d.py + dy / zoom }); }}
            onPointerUp={() => { setTimeout(() => { drag.current = null; }); }}
            onClick={(e) => { if (drag.current?.moved) return; if (zoom === 1) { towards(e); setZoom(2); } else { setZoom(1); setPan({ x: 0, y: 0 }); } }}
            className={`pic-view-img max-w-full max-h-full object-contain rounded-[10px] select-none touch-none ${zoom === 1 ? "cursor-zoom-in" : "cursor-grab active:cursor-grabbing"}`}
            style={{ transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`, transformOrigin: `${at.x}% ${at.y}%` }} />
        </div>
      </dialog>
    </>
  );
}
