"use client";
// One person on a record (Kirill, 2026-12-03: "visually imagine it as a card; there is a work card and a social card; social card is
// Pantara Life, put it as coming soon"): a small card in the person's own colour, their picture over its band, name, role and headline, and
// the way to their whole profile; a press turns it to Pantara Life, with the way to their card there (Checklist 79), nothing of theirs on it. Both sides sit in one grid
// cell, so the card is as tall as its taller side and nothing jumps; the side turned away is inert, so a screen reader and the keyboard
// meet one side at a time.
import Link from "next/link";
import { useState } from "react";
import { stateWord } from "@/ui/labels";
import { MARK_WORDS } from "@/core/claims";
import { Mark } from "@/ui/Mark";
import { PictureArt } from "@/modules/accounts/ui/settings/PicturePicker";
import { personLook, BRICKS } from "../person/look";
import { initialsFor } from "./initials";
import "../person/person.css";

type Person = { id: string; name: string | null; role: string; headline: string | null; bio: string | null; /** the picture they chose (0112), else their default */ picture?: string | null };

export function PersonCard({ p, showRole, href, handle }: { p: Person; showRole: boolean; /** their whole profile */ href: string; /** the company's handle, for their initials */ handle: string }) {
  const [life, setLife] = useState(false);
  const name = p.name ?? "A member";
  const look = personLook(p.id);
  const style = { "--ph": `var(--color-${look.hue})`, "--ph-room": `var(--color-${look.hue}-room)`, "--ph-deep": `var(--color-${look.hue}-deep)`, "--pf-r": "22px" } as React.CSSProperties;
  return (
    <div className="grid [perspective:1400px] min-w-0" style={style}>
      <article className="pf-face" data-turned={life || undefined} inert={life} aria-hidden={life} aria-label={name}>
        <div aria-hidden className="pf-band !h-[64px]">{BRICKS.slice(0, 6).map(([x, y], i) => <span key={i} className="pf-brick !size-4 !rounded-[5px]" style={{ "--i": i, "--x": `${x * 1.5 % 96}%`, "--y": `${y}%` } as React.CSSProperties} />)}</div>
        <div className="px-5 pb-5 grid gap-3 content-start">
          <span className="pf-avatar size-[64px] rounded-[20px] overflow-hidden text-[22px] -mt-[34px] !border-4"><PictureArt picture={p.picture ?? look.picture} initials={initialsFor(p.name, handle)} /></span>
          <div className="grid gap-0.5 min-w-0">
            <b className="text-[17px] tracking-[-0.02em] leading-snug [overflow-wrap:anywhere]">{name}</b>
            {showRole && <span className="text-[13px] text-ink-2">{stateWord("role", p.role)}</span>}
          </div>
          {/* their own words: a claim nothing checks, so it says so in grey (Checklist 84) */}
          {p.headline && <p className="text-[14px] font-semibold leading-[1.35] line-clamp-2">{p.headline} <span className="align-middle inline-flex rounded-full px-2 py-[1px] text-[11px] font-semibold bg-[color:var(--color-mute-room)] text-[color:var(--color-mute-deep)] whitespace-nowrap">{MARK_WORDS.said}</span></p>}
          {p.bio && <p className="text-[13.5px] text-ink-2 leading-[1.45] line-clamp-2 whitespace-pre-wrap">{p.bio}</p>}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link href={href} className="pf-cta !h-10 !px-4 !text-[13.5px]">View profile</Link>
            <button type="button" onClick={() => setLife(true)} aria-pressed={life} className="pf-turn !h-10"><Mark size={14} />Social (Pantara Life)</button>
          </div>
        </div>
      </article>
      <article className="pf-face pf-life" data-turned={!life || undefined} inert={!life} aria-hidden={!life} aria-label={`${name}, Pantara Life`}>
        <div className="grid content-center justify-items-center gap-3 text-center p-5 min-h-full">
          <span aria-hidden className="pf-life-mark !size-[72px] !rounded-[22px]"><Mark size={44} /></span>
          <b className="font-display font-[800] text-[20px] tracking-[-0.03em]">Social profile <span className="text-ink-2">(Pantara Life)</span></b>
          <p className="text-[13px] text-ink-2 max-w-[34ch]">The person behind the work: what they are building, looking for and can offer, as far as they share it.</p>
          <Link href={`/life/${p.id}`} className="pf-cta !h-9 !px-4 !text-[13px]">Open their card</Link>
          <button type="button" onClick={() => setLife(false)} className="pf-turn !h-9">Back to work</button>
        </div>
      </article>
    </div>
  );
}
