"use client";
// A person's profile as a card (Kirill, 2026-12-03: "visually imagine it as a card; there is a work card and a social card; social card
// is Pantara Life, put it as coming soon"). The work side leads: a band in the person's colour with Pantara's rounded squares drifting
// in it, their picture over its edge, name, headline and where they work, their company's Trust Score as a ring that draws itself, and
// three figures that count up. A press turns the card to Pantara Life, which says it is coming soon and keeps nothing of theirs. Both sides
// sit in one grid cell, so the card is as tall as its taller side and nothing jumps; the side turned away is inert. Still under reduced motion.
import Link from "next/link";
import { useState } from "react";
import { CountUp } from "@/ui/CountUp";
import { Mark } from "@/ui/Mark";
import { PictureArt } from "@/modules/accounts/ui/settings/PicturePicker";
import { BRICKS } from "./look";
import "./person.css";

export type ProfileFace = {
  name: string; initials: string; /** a default picture (default:0 to 7) */ picture: string; /** the field colour it wears (d-pr, d-ds, …) */ hue: string;
  headline: string | null; role: string | null; company: { name: string; href: string }; facts: string[];
  score: number | null; jobs: number; mutuals: number | null; since: number; message: string | null;
};

const R = 42, C = 2 * Math.PI * R;

/** The company's Trust Score as a ring that draws itself to its value, the figure in its middle. */
function Ring({ value }: { value: number }) {
  const off = C * (1 - Math.max(0, Math.min(100, value)) / 100);
  return (
    <span className="pf-ring relative grid place-items-center size-[112px] shrink-0">
      <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="8" className="pf-ring-track" />
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} className="pf-ring-arc" style={{ "--c": C, "--off": off } as React.CSSProperties} />
      </svg>
      <span className="relative grid justify-items-center leading-none">
        <b className="font-display font-[800] text-[30px] tracking-[-0.04em] tabular-nums"><CountUp to={value} ms={1200} /></b>
        <span className="text-[11px] font-semibold text-ink-3 mt-1">of 100</span>
      </span>
    </span>
  );
}

export function ProfileCard({ f }: { f: ProfileFace }) {
  const [life, setLife] = useState(false);
  const style = { "--ph": `var(--color-${f.hue})`, "--ph-room": `var(--color-${f.hue}-room)`, "--ph-deep": `var(--color-${f.hue}-deep)` } as React.CSSProperties;
  const turn = (to: boolean) => <button type="button" onClick={() => setLife(to)} aria-pressed={life} className="pf-turn">{to ? <><Mark size={16} />Pantara Life</> : "Back to work"}</button>;
  return (
    <section aria-label={`${f.name}'s profile`} className="pf-card grid [perspective:1600px] min-w-0" style={style}>
      {/* the work side */}
      <article className="pf-face" data-turned={life || undefined} inert={life} aria-hidden={life}>
        <div aria-hidden className="pf-band">{BRICKS.map(([x, y], i) => <span key={i} className="pf-brick" style={{ "--i": i, "--x": `${x}%`, "--y": `${y}%` } as React.CSSProperties} />)}</div>
        <div className="px-5 md:px-8 pb-6 grid gap-6">
          <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-end">
            <span className="pf-avatar size-[104px] md:size-[120px] rounded-[30px] overflow-hidden text-[34px] -mt-[56px] md:-mt-[64px]"><PictureArt picture={f.picture} initials={f.initials} /></span>
            <div className="grid gap-1.5 min-w-0">
              <h1 className="font-display font-[800] text-[30px] md:text-[38px] tracking-[-0.04em] leading-[1.02] text-ink [overflow-wrap:anywhere]">{f.name}</h1>
              {f.headline && <p className="text-[15.5px] font-semibold leading-snug text-ink">{f.headline}</p>}
              <p className="text-[14px] text-ink-2">{f.role && <>{f.role} at </>}<Link href={f.company.href} className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{f.company.name}</Link></p>
              {f.facts.length > 0 && <ul className="flex flex-wrap gap-1.5 pt-1">{f.facts.map((x) => <li key={x} className="rounded-full bg-sunk px-2.5 py-1 text-[12.5px] font-semibold text-ink-2">{x}</li>)}</ul>}
            </div>
            {f.score !== null && (
              <div className="grid justify-items-center gap-1 md:justify-self-end">
                <Ring value={f.score} />
                <span className="text-[12px] font-semibold text-ink-2 text-center">Trust Score<span className="block font-normal text-ink-3">{f.company.name}</span></span>
              </div>
            )}
          </div>
          <dl className="pf-stats grid grid-cols-3 rounded-[18px] overflow-hidden">
            {[["Confirmed jobs", f.jobs], ["Mutuals", f.mutuals], ["On Pantara since", f.since]].map(([label, v]) => (
              <div key={label as string} className="grid gap-1 px-4 py-3.5 min-w-0">
                <dt className="text-[12px] font-semibold text-ink-3 order-2">{label}</dt>
                <dd className="order-1 font-display font-[800] text-[24px] md:text-[28px] tracking-[-0.035em] leading-none tabular-nums">{v === null ? "None" : label === "On Pantara since" ? v : <CountUp to={v as number} />}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-2.5">
            {f.message && <Link href={f.message} className="pf-cta">Message</Link>}
            <Link href={f.company.href} className="pf-ghost">Company record</Link>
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
            <h2 className="font-display font-[800] text-[28px] md:text-[34px] tracking-[-0.035em] leading-tight">Pantara Life</h2>
            <p className="text-[14.5px] text-ink-2 max-w-[44ch]">The person behind the work: what they love, the causes they back and where they are headed.</p>
          </div>
          <ul aria-hidden className="flex flex-wrap justify-center gap-2">{["Interests", "Causes", "Charities", "Goals"].map((x) => <li key={x} className="pf-ghost-chip">{x}</li>)}</ul>
          {turn(false)}
        </div>
      </article>
    </section>
  );
}
