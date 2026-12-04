"use client";
// A person's profile as a card (Kirill, 2026-12-03: "visually imagine it as a card; there is a work card and a social card; social card
// is Pantara Life, put it as coming soon"). The work side leads: a band in the person's colour with Pantara's rounded squares drifting
// in it, the picture they chose over its edge, name, headline and where they work, the badges they wear, and three figures that count up.
// No Trust Score: it is the company's, not theirs (the user, 2026-12-03: "then remove this"). The buttons are the page's own: a profile's
// Message and Company record, or a one-person company's record's Follow, Write, Vouch and Report (or its owner's Edit the record). A press
// turns the card to Pantara Life, which says it is coming soon and keeps nothing of theirs. Both sides sit in one grid cell, so the card is
// as tall as its taller side and nothing jumps; the side turned away is inert. Still under reduced motion.
import Link from "next/link";
import { useState } from "react";
import { CountUp } from "@/ui/CountUp";
import { Mark } from "@/ui/Mark";
import { PictureArt } from "@/modules/accounts/ui/settings/PicturePicker";
import "./person.css";

export type ProfileFace = {
  name: string; initials: string; /** the picture they chose, else their default (default:0 to 7) */ picture: string; /** the field colour it wears (d-pr, d-ds, …) */ hue: string;
  headline: string | null; /** under the name: their role at the company, or a one-person company's handle */ where: { role: string | null; company: { name: string; href: string } } | { handle: string };
  facts: string[]; jobs: number; mutuals: number | null; since: number;
};

export function ProfileCard({ f, actions, badges, heading = 1 }: { f: ProfileFace; /** the page's own buttons */ actions?: React.ReactNode; /** the badges they wear */ badges?: React.ReactNode;
  /** the name is the page's heading (1), or a heading under the page's own */ heading?: 1 | 2 }) {
  const [life, setLife] = useState(false);
  const style = { "--ph": `var(--color-${f.hue})`, "--ph-room": `var(--color-${f.hue}-room)`, "--ph-deep": `var(--color-${f.hue}-deep)` } as React.CSSProperties;
  const turn = (to: boolean) => <button type="button" onClick={() => setLife(to)} aria-pressed={life} className="pf-turn">{to ? <><Mark size={16} />Social profile (Pantara Life)</> : "Back to work"}</button>;
  const Name = heading === 1 ? "h1" : "h2";
  return (
    <section aria-label={`${f.name}'s profile`} className="pf-card grid [perspective:1600px] min-w-0" style={style}>
      {/* the work side */}
      <article className="pf-face" data-turned={life || undefined} inert={life} aria-hidden={life}>
        {/* the band carries Pantara's mark once, on the right, as a record's cover does (the client 2026-12-04: the scattered squares read as random) */}
        <div aria-hidden className="pf-band"><span className="cover-mark"><i /><i /><i /><i /></span></div>
        <div className="px-5 md:px-8 pb-6 grid gap-6">
          <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)] md:items-end">
            <span className="pf-avatar size-[104px] md:size-[120px] rounded-[30px] overflow-hidden text-[34px] -mt-[56px] md:-mt-[64px]"><PictureArt picture={f.picture} initials={f.initials} /></span>
            <div className="grid gap-1.5 min-w-0">
              <Name className="font-display font-[800] text-[30px] md:text-[38px] tracking-[-0.04em] leading-[1.02] text-ink [overflow-wrap:anywhere]">{f.name}</Name>
              {f.headline && <p className="text-[15.5px] font-semibold leading-snug text-ink">{f.headline}</p>}
              {"handle" in f.where ? <p className="text-[14px] text-ink-2">@{f.where.handle}</p>
                : <p className="text-[14px] text-ink-2">{f.where.role && <>{f.where.role} at </>}<Link href={f.where.company.href} className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{f.where.company.name}</Link></p>}
              {(f.facts.length > 0 || badges) && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {badges}
                  {f.facts.map((x) => <span key={x} className="rounded-full bg-sunk px-2.5 py-1 text-[12.5px] font-semibold text-ink-2">{x}</span>)}
                </div>
              )}
            </div>
          </div>
          <dl className="pf-stats grid grid-cols-3 rounded-[18px] overflow-hidden">
            {[["Confirmed jobs", f.jobs], ["Mutuals", f.mutuals], ["On Pantara since", f.since]].map(([label, v]) => (
              <div key={label as string} className="grid gap-1 px-4 py-3.5 min-w-0">
                <dt className="text-[12px] font-semibold text-ink-3 order-2">{label}</dt>
                <dd className="order-1 font-display font-[800] text-[24px] md:text-[28px] tracking-[-0.035em] leading-none tabular-nums">{v === null ? 0 : label === "On Pantara since" ? v : <CountUp to={v as number} />}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-2.5">
            {actions}
            <span className="ml-auto">{turn(true)}</span>
          </div>
        </div>
      </article>
      {/* Pantara Life: coming soon, nothing of theirs on it */}
      <article className="pf-face pf-life" data-turned={!life || undefined} inert={!life} aria-hidden={!life}>
        <div className="grid content-center justify-items-center gap-5 text-center px-6 py-10 min-h-full">
          <span aria-hidden className="pf-life-mark"><Mark size={72} /></span>
          <div className="grid gap-2">
            <span className="justify-self-center rounded-full bg-surface px-3 py-1 text-[12.5px] font-bold text-[color:var(--house-ink)]">Coming soon</span>
            <h2 className="font-display font-[800] text-[28px] md:text-[34px] tracking-[-0.035em] leading-tight">Social profile <span className="text-ink-2">(Pantara Life)</span></h2>
            <p className="text-[14.5px] text-ink-2 max-w-[44ch]">The person behind the work: what they love, the causes they back and where they are headed.</p>
          </div>
          <ul aria-hidden className="flex flex-wrap justify-center gap-2">{["Interests", "Causes", "Charities", "Goals"].map((x) => <li key={x} className="pf-ghost-chip">{x}</li>)}</ul>
          {turn(false)}
        </div>
      </article>
    </section>
  );
}

/** A profile's own buttons: write to their company, and its record. */
export function ProfileActions({ message, record }: { message: string | null; record: string }) {
  return <>{message && <Link href={message} className="pf-cta">Message</Link>}<Link href={record} className="pf-ghost">Company record</Link></>;
}
