"use client";
// One person on a record as two cards, work and social, that flip (client call 2026-10-19, item 14). Both faces sit in one grid cell, so the
// card is as tall as its taller face and nothing jumps; the face turned away is inert, so a screen reader and the keyboard meet one face at a time.
import { useState } from "react";
import { stateWord } from "@/ui/labels";
import type { SocialCard } from "@/modules/accounts/cards";
import { SocialFace, WORK_HUE, SOCIAL_HUE } from "@/modules/accounts/ui/CardFaces";

type Person = { id: string; name: string | null; role: string; headline: string | null; bio: string | null; social: Partial<SocialCard> | null };

const face = "[grid-area:1/1] rounded-[22px] p-5 grid gap-3 content-start min-w-0 [backface-visibility:hidden] motion-safe:transition-transform motion-safe:duration-500";

export function PersonCard({ p, showRole, startSocial = false }: { p: Person; showRole: boolean; /** Settings' preview opens on the side being written */ startSocial?: boolean }) {
  const [social, setSocial] = useState(startSocial);
  const name = p.name ?? "A member";
  const flip = p.social ? (
    <button type="button" onClick={() => setSocial((v) => !v)} aria-pressed={social}
      className="justify-self-start rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12.5px] font-semibold hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
      {social ? "↺ Back to work" : "↻ Flip to their social side"}
    </button>
  ) : null;
  const head = (tag: string, hue: string) => (
    <div className="flex items-center justify-between gap-2">
      <b className="text-[15px] tracking-[-0.02em] min-w-0">{name}{showRole && <span className="font-normal text-ink-2"> · {stateWord("role", p.role)}</span>}</b>
      <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] rounded-full px-2 py-0.5" style={{ background: hue, color: "var(--color-ink)" }}>{tag}</span>
    </div>
  );
  // no social side posted: the work card alone, no flip. With one, work always leads (its name and role at least) and the social side is a flip away
  if (!p.social) {
    return (
      <div className="rounded-[22px] p-5 grid gap-3 content-start min-w-0 bg-surface" style={{ boxShadow: `inset 3px 0 0 ${WORK_HUE.solid}` }}>
        {head("Work", WORK_HUE.room)}<WorkFace p={p} />
      </div>
    );
  }
  return (
    <div className="grid [perspective:1400px] min-w-0">
      <div className={face + " bg-surface"} style={{ transform: social ? "rotateY(180deg)" : "rotateY(0deg)", boxShadow: `inset 3px 0 0 ${WORK_HUE.solid}` }} inert={social} aria-hidden={social}>
        {head("Work", WORK_HUE.room)}<WorkFace p={p} />{flip}
      </div>
      <div className={face} style={{ background: SOCIAL_HUE.room, transform: social ? "rotateY(0deg)" : "rotateY(-180deg)" }} inert={!social} aria-hidden={!social}>
        {head("Social", "var(--color-surface)")}<SocialFace card={p.social} />{flip}
      </div>
    </div>
  );
}

function WorkFace({ p }: { p: Person }) {
  return (
    <div className="grid gap-1.5">
      {p.headline && <p className="text-[14px] font-semibold leading-[1.35]">{p.headline}</p>}
      {p.bio && <p className="text-[13.5px] text-ink-2 whitespace-pre-wrap leading-[1.45]">{p.bio}</p>}
    </div>
  );
}
