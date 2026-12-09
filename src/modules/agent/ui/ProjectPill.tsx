"use client";
// Which project this chat is in, in the composer (design/31 "The live work line"). On the full Studio a press offers another project or a new chat.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { Tile } from "./projectParts";

const ROOM = 6;
const item = "flex items-center gap-2 min-h-9 rounded-[10px] px-2 text-[13px] text-ink hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink";

export function ProjectPill({ id, title, others, wide }: { /** a narrow column: its own row, the full title up to two lines */ wide?: boolean; id: string; title: string; /** projects to move to; none = a fixed pill (a project's own column) */ others?: { id: string; title: string }[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", esc); window.addEventListener("pointerdown", away);
    return () => { window.removeEventListener("keydown", esc); window.removeEventListener("pointerdown", away); };
  }, [open]);
  const face = <><Tile id={id} label={title} size={24} /><span className={`min-w-0 text-[12.5px] font-semibold text-ink ${wide ? "line-clamp-2 break-words py-1" : "max-w-[104px] sm:max-w-[160px] truncate"}`}>{title}</span></>;
  const pill = `inline-flex max-w-full items-center gap-1.5 min-h-[34px] ${wide ? "rounded-[18px] basis-full" : "rounded-full"} border border-line bg-sunk pl-[5px] pr-2.5`;
  if (!others) return <span className={pill} title={`This chat is in ${title}`}>{face}</span>;
  return (
    <div ref={root} className={`relative max-w-full shrink-0 ${wide ? "basis-full" : ""}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" aria-label={`In ${title}. Change project`} className={`${pill} tap-44 hover:bg-line/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink`}>{face}<Icon name="chevron" size={12} className="rotate-90 text-ink-3" /></button>
      {open && (
        <div className="absolute bottom-full left-0 z-30 mb-2 grid w-[min(260px,calc(100vw-32px))] gap-0.5 rounded-[14px] border border-line bg-surface p-1.5 shadow-[0_24px_60px_-20px_rgba(29,19,32,0.45)]">
          <Link href={`/studio?project=${id}`} className={item}><Icon name="plus" size={14} />New conversation in this project</Link>
          <Link href="/studio?new=1" className={item}><Icon name="plus" size={14} />New conversation, no project</Link>
          {others.slice(0, ROOM).map((o) => <Link key={o.id} href={`/studio?project=${o.id}`} title={o.title} className={item}><Tile id={o.id} label={o.title} size={20} /><span className="truncate">{o.title}</span></Link>)}
        </div>
      )}
    </div>
  );
}
