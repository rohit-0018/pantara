"use client";
// One Download for a made piece: the formats the download route serves, named plainly; one format downloads straight away (owner 2026-12-05).
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/ui/icons";
import type { WorkLive } from "@/modules/studio/ai-queries";
import { PieceIcon, pieceIcon } from "./PieceBar";

const OFFICE = { docx: "Word", pptx: "PowerPoint", xlsx: "Excel" } as const;
export type Choice = { name: string; ext: string; to: string };

/** Pure: what the route serves for this piece, its own form first (the route's default), then its text when it has one. */
export function downloadChoices(w: Pick<WorkLive, "form" | "file" | "download" | "excerpt">): Choice[] {
  const first: Choice = w.form === "picture" ? { name: "Picture", ext: "", to: w.download }
    : w.form === "site" ? { name: "Web page", ext: ".html", to: w.download }
    : w.form === "visual" ? { name: "Picture", ext: ".svg", to: w.download }
    : w.file ? { name: OFFICE[w.file], ext: `.${w.file}`, to: w.download }
    : { name: "Text", ext: ".md", to: w.download };
  const text = first.ext !== ".md" && w.form !== "picture" && w.excerpt ? [{ name: "Text", ext: ".md", to: `${w.download}?as=md` }] : [];
  return [first, ...text];
}
const said = (c: Choice) => (c.ext ? `${c.name} (${c.ext})` : c.name);

export function DownloadMenu({ w }: { w: Pick<WorkLive, "form" | "file" | "download" | "excerpt"> }) {
  const choices = downloadChoices(w);
  const [open, setOpen] = useState(false);
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null), menu = useRef<HTMLDivElement>(null);
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
  const shut = (focus = true) => { setOpen(false); if (focus) btn.current?.focus(); };
  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) menu.current?.animate([{ opacity: 0, transform: "translateY(-4px) scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 140, easing: "cubic-bezier(.16,1,.3,1)" });
    const out = (e: PointerEvent) => { if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const away = () => setOpen(false); // a press in the site frame reaches no listener here, only this window blur (owner 2026-12-05)
    document.addEventListener("pointerdown", out);
    window.addEventListener("blur", away);
    return () => { document.removeEventListener("pointerdown", out); window.removeEventListener("blur", away); };
  }, [open]);
  if (choices.length === 1) return <PieceIcon icon="download" label={`Download ${said(choices[0]!)}`} href={choices[0]!.to} download />;
  const key = (e: React.KeyboardEvent) => {
    const all = items(), at = all.indexOf(document.activeElement as HTMLElement);
    const to = e.key === "ArrowDown" ? (at + 1) % all.length : e.key === "ArrowUp" ? (at - 1 + all.length) % all.length : e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : -1;
    if (to >= 0) { e.preventDefault(); all[to]?.focus(); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); shut(); } // the dialog it sits in stays open (owner 2026-12-05)
    else if (e.key === "Tab") shut(false);
  };
  return (
    <div className="relative">
      <button ref={btn} type="button" aria-label="Download" title="Download" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} className={`${pieceIcon} aria-expanded:bg-sunk aria-expanded:text-ink`}
        onClick={() => setOpen((o) => !o)} onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setOpen(true); } else if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); } }}>
        <Icon name="download" size={16} />
      </button>
      {open && (
        <div ref={menu} id={id} role="menu" aria-label="Download as" onKeyDown={key}
          className="absolute right-0 top-full z-30 mt-1.5 grid w-[240px] gap-0.5 rounded-[14px] border border-line bg-surface p-1 shadow-[0_12px_32px_-12px_rgb(0_0_0/.45)] origin-top-right">
          {choices.map((c) => (
            <a key={c.to} role="menuitem" tabIndex={-1} href={c.to} download aria-label={said(c)} onClick={() => shut()}
              className="flex min-h-11 md:min-h-9 items-center gap-2.5 whitespace-nowrap rounded-[10px] px-3 text-[13px] font-semibold text-ink hover:bg-sunk focus:bg-sunk outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink">
              <Icon name="download" size={14} className="text-ink-3" />
              <span className="flex-1">{c.name}</span>
              {c.ext && <span className="text-[12px] font-medium text-ink-3">{c.ext}</span>}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
