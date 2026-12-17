"use client";
// A person's profile as a card (Kirill, 2026-12-03: "visually imagine it as a card; there is a work card and a social card; social card
// is Pantara Life, put it as coming soon"). The work side leads: a band in the person's colour with Pantara's mark on it, the picture they
// chose over its edge, name, headline and where they work, where they are and their links, the badges they wear, and four figures that count
// up. No Trust Score: it is the company's, not theirs (the user, 2026-12-03: "then remove this"). The buttons are the page's own. A press
// turns the card to Pantara Life, which says it is coming soon and keeps nothing of theirs. Both sides sit in one grid cell, so the card is
// as tall as its taller side and nothing jumps; the side turned away is inert. Still under reduced motion.
import Link from "next/link";
import { useState } from "react";
import { CountUp } from "@/ui/CountUp";
import { Mark } from "@/ui/Mark";
import { Icon } from "@/ui/icons";
import { Button, ButtonLink } from "@/ui/prim";
import { PictureArt } from "@/modules/accounts/ui/settings/PicturePicker";
import "./person.css";

/** The kinds of link, in words (Settings stores the kind as a lowercase code). */
const LINK_WORD: Record<string, string> = { website: "Website", linkedin: "LinkedIn", x: "X", github: "GitHub" };

export type ProfileFace = {
  name: string; initials: string; /** the picture they chose, else their default (default:0 to 7) */ picture: string; /** the field colour it wears (d-pr, d-ds, …) */ hue: string;
  headline: string | null; /** the page the headline came from, when it was drafted from their links (0166): shown as "Said by them" */ headlineFrom?: string | null; /** under the name: their role at the company, or a one-person company's handle */ where: { role: string | null; company: { name: string; href: string } } | { handle: string };
  location: string | null; trade: string | null; links: { kind: string; url: string }[];
  jobs: number; clients: number; vouches: number; since: number;
};

export function ProfileCard({ f, actions, badges, heading = 1, life: lifeHref = null }: { f: ProfileFace; /** the page's own buttons */ actions?: React.ReactNode; /** the badges they wear */ badges?: React.ReactNode;
  /** the name is the page's heading (1), or a heading under the page's own */ heading?: 1 | 2; /** their posted Pantara Life card (Checklist 79), when this reader may open it */ life?: string | null }) {
  const [life, setLife] = useState(false);
  const style = { "--ph": `var(--color-${f.hue})`, "--ph-room": `var(--color-${f.hue}-room)`, "--ph-deep": `var(--color-${f.hue}-deep)` } as React.CSSProperties;
  const Name = heading === 1 ? "h1" : "h2";
  const figures: [string, number, boolean][] = [["Confirmed jobs", f.jobs, true], ["Clients", f.clients, true], ["Vouches", f.vouches, true], ["On Pantara since", f.since, false]];
  return (
    <section aria-label={`${f.name}'s profile`} className="pf-card grid [perspective:1600px] min-w-0" style={style}>
      {/* the work side */}
      <article className="pf-face" data-turned={life || undefined} inert={life} aria-hidden={life}>
        {/* the band carries Pantara's mark once, on the right, as a record's cover does (the client 2026-12-04: the scattered squares read as random) */}
        <div aria-hidden className="pf-band"><span className="cover-mark"><i /><i /><i /><i /></span></div>
        <div className="px-5 md:px-8 pb-6 grid gap-6">
          <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-end">
            <span className="pf-avatar size-[104px] md:size-[124px] rounded-[30px] overflow-hidden text-[34px] -mt-[56px] md:-mt-[66px]"><PictureArt picture={f.picture} initials={f.initials} /></span>
            <div className="grid gap-1.5 min-w-0">
              <Name className="font-display font-[800] text-[30px] md:text-[38px] tracking-[-0.04em] leading-[1.02] text-ink [overflow-wrap:anywhere]">{f.name}</Name>
              {f.headline && <p className="text-[15.5px] font-semibold leading-snug text-ink">{f.headline}{f.headlineFrom && <span className="ml-2 align-middle rounded-full bg-sunk px-2 py-0.5 text-[11px] font-semibold text-ink-2" title={`Drafted from their ${LINK_WORD[f.headlineFrom] ?? f.headlineFrom} and kept by them; nobody has confirmed it yet`}>Said by them</span>}</p>}
              {"handle" in f.where ? <p className="text-[14px] text-ink-2">@{f.where.handle}</p>
                : <p className="text-[14px] text-ink-2">{f.where.role && <>{f.where.role} at </>}<Link href={f.where.company.href} className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{f.where.company.name}</Link></p>}
            </div>
            {/* the Pantara Life turn sits top right on a wide card, under the buttons on a phone */}
            <Button type="button" tone="line" size="sm" onClick={() => setLife(true)} aria-pressed={life} className="pf-lifebtn max-md:hidden md:self-start md:mt-4"><Mark size={16} />Pantara Life</Button>
          </div>
          {(f.location || f.trade || f.links.length > 0 || badges) && (
            <div className="flex flex-wrap items-center gap-1.5 -mt-2">
              {badges}
              {f.location && <span className="pf-chip"><Icon name="pin" size={13} />{f.location}</span>}
              {f.trade && <span className="pf-chip"><Icon name="work" size={13} />{f.trade}</span>}
              {f.links.map((l) => (
                <a key={l.url} href={l.url} rel="noopener noreferrer" target="_blank" className="pf-chip pf-link"><Icon name="open" size={13} />{LINK_WORD[l.kind] ?? "Link"}</a>
              ))}
            </div>
          )}
          <dl className="pf-stats grid grid-cols-2 md:grid-cols-4 rounded-[18px] overflow-hidden">
            {figures.map(([label, v, count]) => (
              <div key={label} className="grid gap-1 px-4 py-3.5 min-w-0">
                <dt className="text-[12px] font-semibold text-ink-3 order-2">{label}</dt>
                <dd className="order-1 font-display font-[800] text-[24px] md:text-[28px] tracking-[-0.035em] leading-none tabular-nums">{count ? <CountUp to={v} /> : v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-2.5">
            {actions}
            <Button type="button" tone="line" size="sm" onClick={() => setLife(true)} aria-pressed={life} className="pf-lifebtn md:hidden ml-auto"><Mark size={16} />Pantara Life</Button>
          </div>
        </div>
      </article>
      {/* Pantara Life (Checklist 79): a way to their card when they posted one; nothing of theirs is drawn here */}
      <article className="pf-face pf-life" data-turned={!life || undefined} inert={!life} aria-hidden={!life}>
        <div className="grid content-center justify-items-center gap-5 text-center px-6 py-10 min-h-full">
          <span aria-hidden className="pf-life-mark"><Mark size={72} /></span>
          <div className="grid gap-2">
            <h2 className="font-display font-[800] text-[28px] md:text-[34px] tracking-[-0.035em] leading-tight">Pantara Life</h2>
            <p className="text-[13.5px] text-ink-2">{lifeHref ? "What they are building, looking for and can offer, as far as they share it." : "They have not posted a Pantara Life card."}</p>
          </div>
          <span className="flex flex-wrap justify-center gap-2">
            {lifeHref && <ButtonLink href={lifeHref} size="sm">Open their Pantara Life card</ButtonLink>}
            <Button type="button" tone="line" size="sm" onClick={() => setLife(false)}>Back to work</Button>
          </span>
        </div>
      </article>
    </section>
  );
}

/** A profile's own buttons: write to their company, its record, and the person's own way to edit what it says. */
export function ProfileActions({ message, record, edit }: { message: string | null; record: string; /** their own profile: where it is written */ edit?: string | null }) {
  return <>
    {message && <ButtonLink href={message}>Message</ButtonLink>}
    {edit && <ButtonLink href={edit} tone="dark">Edit profile</ButtonLink>}
    <ButtonLink href={record} tone="line">Company record</ButtonLink>
  </>;
}
