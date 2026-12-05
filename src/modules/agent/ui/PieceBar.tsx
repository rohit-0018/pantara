"use client";
// One head for a made piece, beside the chat and full screen: what it is in one line, icons for the rest, Change it the one action (client 2026-12-04: "top bar … very boring").
import Link from "next/link";
import { Mark } from "@/ui/Mark";
import { Icon, type IconName } from "@/ui/icons";

export const KIND = { site: "Website", visual: "Logo", text: "Document", picture: "Picture", doc: "Google Doc · in your Drive", sheet: "Google Sheet · in your Drive", slides: "Google Slides · in your Drive", drive: "Saved to Drive", mail: "Draft mail" } as const;
const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
export const pieceIcon = `grid place-items-center size-11 md:size-9 rounded-full text-ink-2 hover:bg-sunk hover:text-ink transition-[background-color,scale] active:scale-[.94] ${ring}`;

export function PieceBar({ title, form, running, version, project, note, onClose, children, inline }: {
  title: string; form: keyof typeof KIND; running?: boolean; /** "2 of 3" */ version?: string; project?: { code: string; href: string } | null;
  /** what a draft is not yet, folded behind one chip */ note?: string | null; onClose: () => void; children?: React.ReactNode; /** wide: the actions on the title's line */ inline?: boolean;
}) {
  return (
    <header className="relative grid gap-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 min-w-0">
        <span aria-hidden className="shrink-0 grid place-items-center size-10 rounded-[12px] bg-sunk border border-line"><Mark size={20} className={running ? "mark-think" : undefined} /></span>
        <div className="grid min-w-0 flex-1 basis-0">
          <h2 className="text-[15px] font-semibold text-ink truncate">{title}</h2>
          <div className="flex flex-wrap items-center gap-x-1.5 text-[12px] text-ink-3 min-w-0">
            <span>{KIND[form]}{running ? " · being made" : ""}{version ? ` · version ${version}` : ""}</span>
            {project && <>· <Link href={project.href} className={`font-semibold text-ink-2 underline-offset-2 hover:underline ${ring}`}>Project {project.code}</Link></>}
            {note && (
              <details onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.open = false; }}>
                <summary className={`list-none cursor-pointer rounded-full bg-sunk px-2 leading-[20px] text-[11px] font-semibold text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden ${ring}`}>Not live yet</summary>
                <p className="absolute left-0 top-[52px] z-20 w-full max-w-[360px] rounded-[12px] border border-line bg-surface p-3 text-[12px] leading-[1.5] text-ink-2 shadow-[0_12px_32px_-12px_rgb(0_0_0/.45)]">{note}</p>
              </details>
            )}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className={`${pieceIcon} order-2`}><Icon name="x" size={16} /></button>
        {children && <div className={`order-3 w-full flex flex-wrap items-center gap-1.5 ${inline ? "md:order-1 md:w-auto" : ""}`}>{children}</div>}
      </div>
    </header>
  );
}

/** An icon action with its name said on hover and to screen readers. */
export function PieceIcon({ icon, label, onClick, href, download }: { icon: IconName; label: string; onClick?: () => void; href?: string; download?: boolean }) {
  return href
    ? <a href={href} download={download} aria-label={label} title={label} className={pieceIcon}><Icon name={icon} size={16} /></a>
    : <button type="button" onClick={onClick} aria-label={label} title={label} className={pieceIcon}><Icon name={icon} size={16} /></button>;
}

export const changeBtn = `btn-depth inline-flex items-center h-11 md:h-9 px-4 rounded-full bg-brand text-[#1b1420] text-[12.5px] font-bold hover:bg-brand-lo transition-[background-color,scale] active:scale-[.97] ${ring}`;
export const editBtn = "inline-flex items-center gap-1.5 h-11 md:h-9 px-4 rounded-full border border-line text-[12.5px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink transition-[background-color,scale] active:scale-[.97] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
export const pencil = <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" /></svg>;
