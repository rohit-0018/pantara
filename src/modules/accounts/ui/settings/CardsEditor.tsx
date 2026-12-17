"use client";
// Settings · Your cards (client call 2026-11-26, 41:14: "for the cards, it should be visibly like a card. Two cards ... One for work
// profile, one for Pantara Life. If you don't have Pantara Life and you're not premium, put it like locked"): the two cards people meet,
// side by side, drawn from what is saved (work) and what is typed (Pantara Life, the social card), as a member, a signed-out visitor or
// you would see them (readableItems, the server's own filter). Pantara Life wears a lock and "Part of House" when the company is not on
// House; the card itself is still written and posted as before (every plan can fill in and show both cards; Plans doc). Under the cards,
// the Pantara Life form: lists are tags, added with Enter or a comma and taken off with their ×; each item has one three-way "who sees
// it". The form still posts what socialCardAction reads: each list as lines, each audience as shown.<item>. While Pantara Life is coming soon
// (`soon`, Kirill 2026-12-03: "social card is Pantara Life, put it as coming soon") its card says so, with nothing to write and no form.
// 2026-12-08: both cards wear the picture they chose; what the chosen viewer meets is a chip beside the switch (it was a sentence under the
// cards), with a way to open the profile itself when others can.
import { useMemo, useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { Button, ButtonLink } from "@/ui/prim";
import { PictureArt } from "./PicturePicker";
import { stateWord } from "@/ui/labels";
import { SocialFace, WORK_HUE, SOCIAL_HUE } from "../CardFaces";
import * as A from "@/app/_actions/settings";
import { SOCIAL_ITEMS, AUDIENCES, AUDIENCE_LABEL, MAX_LIST, audiences, isEmptyCard, listFrom, readableItems, type Audience, type SocialCard, type SocialKey } from "../../cards";

type Viewer = "member" | "guest" | "owner";
const VIEWERS: { v: Viewer; label: string }[] = [{ v: "member", label: "A member" }, { v: "guest", label: "Signed out" }, { v: "owner", label: "You" }];
const AUD_SHORT: Record<Audience, string> = { anyone: "Anyone", members: "Members", me: "Only me" };

const same = (a: SocialCard, b: SocialCard) => SOCIAL_ITEMS.every((i) => JSON.stringify(a[i.key] ?? null) === JSON.stringify(b[i.key] ?? null));
const filled = (v: SocialCard[SocialKey]) => Array.isArray(v) ? v.length > 0 : !!v;

const LOCK = <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>;

/** A profile card: a band in the card's colour with Pantara's mark on its right and the picture over its edge, the name, then what the
 *  card says. */
function Card({ title, hue, initials, picture, children, foot, locked }: { title: string; hue: { room: string; deep: string }; initials: string; picture: string | null; children: React.ReactNode; foot?: React.ReactNode; locked?: React.ReactNode }) {
  return (
    <article aria-label={title} className="grid grid-rows-[auto_1fr_auto] min-h-[340px] rounded-[22px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] overflow-hidden min-w-0">
      <div className="relative h-[92px]" style={{ background: locked ? "var(--color-sunk)" : hue.room }}>
        <span className="absolute left-4 top-3.5 inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-surface text-[12.5px] font-semibold" style={{ color: locked ? "var(--color-ink-2)" : hue.deep }}>{locked && LOCK}{title}</span>
        {locked ? <span className="absolute right-4 top-3.5">{locked}</span> : <span aria-hidden className="absolute right-4 bottom-3 opacity-90"><Mark size={26} /></span>}
        <span aria-hidden className="absolute left-5 -bottom-8 grid size-[68px] rounded-[20px] overflow-hidden border-4 border-surface text-[24px] tracking-[-0.02em]"><PictureArt picture={picture} initials={initials} /></span>
      </div>
      <div className={`px-5 pt-11 pb-4 grid gap-2.5 content-start min-w-0 ${locked ? "opacity-70" : ""}`}>{children}</div>
      {foot && <div className="px-5 pb-5 flex items-center gap-2 flex-wrap">{foot}</div>}
    </article>
  );
}

/** The avatar's letters: the server's own (accounts/setup initialsOf: the name's, else the email's first letter, as the head and the
 *  picture picker draw them); without them, the name's, else the company's first letter. Never a dot (controller's check 2026-11-27). */
const lettersOf = (given: string | undefined, name: string | null, company: string | null | undefined) => {
  if (given?.trim()) return given.trim();
  const words = (name ?? "").trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  if (words.length) return words.slice(0, 2).map((w) => [...w.replace(/^[^\p{L}\p{N}]+/u, "")][0]!.toUpperCase()).join("");
  return ([...(company ?? "").replace(/[^\p{L}\p{N}]/gu, "")][0] ?? "P").toUpperCase();
};

export function CardsEditor({ me, role, saved, shown, postedOn, workShown, company, badges, house, initials, soon = false, picture = null, profile = null }: {
  me: { name: string | null; headline: string | null; bio: string | null }; role: string | null;
  /** the picture they chose (accounts.setPicture), drawn on both cards; null draws the letters */ picture?: string | null;
  /** their profile page on the record, when others can open it */ profile?: string | null;
  saved: SocialCard; shown: unknown; /** the day it went up, already in the person's own date format; null while only they see it */ postedOn: string | null; workShown: boolean;
  /** the company the work card is read on */ company?: string | null; /** the badges the company wears, as the record draws them */ badges?: React.ReactNode;
  /** the company is on House: Pantara Life is open (2026-11-26: locked with "Part of House" otherwise) */ house?: boolean;
  /** the avatar's letters as the server works them out (the name's, else the email's first) */ initials?: string;
  /** Pantara Life is coming soon: its card says so, and there is no form */ soon?: boolean;
}) {
  const savedWho = useMemo(() => audiences(shown), [shown]);
  const [card, setCard] = useState<SocialCard>(saved);
  const [who, setWho] = useState(savedWho);
  const [typing, setTyping] = useState<Partial<Record<SocialKey, string>>>({});
  const [viewer, setViewer] = useState<Viewer>("member");
  // a tag half typed counts as written: Save keeps it and the preview shows it
  const draft: SocialCard = { ...card, ...Object.fromEntries(SOCIAL_ITEMS.filter((i) => i.list).map((i) => [i.key, listFrom([...(card[i.key] as string[]), typing[i.key] ?? ""].join("\n"))])) };
  const dirty = !same(draft, saved) || SOCIAL_ITEMS.some((i) => who[i.key] !== savedWho[i.key]);
  const posted = postedOn !== null;
  const empty = isEmptyCard(draft);

  // what this viewer meets: unposted, everyone but you gets the work card alone; posted, only the items their audience allows
  const items = !soon && (viewer === "owner" || posted) ? readableItems(draft, who, viewer) : {};
  const social = Object.keys(items).length ? items : null;
  const hidden = SOCIAL_ITEMS.filter((i) => filled(draft[i.key]) && !(i.key in items));
  // others read the work side only where the company attaches personal profiles (records/queries profilesFor); you always see your own
  const work = viewer === "owner" || workShown;
  // and a person with nothing they may read is left off the record altogether
  const absent = viewer !== "owner" && !social && !(work && (me.headline || me.bio));
  const name = me.name ?? "Your name";
  const ini = lettersOf(initials, me.name, company);

  const set = <K extends SocialKey>(k: K, v: SocialCard[K]) => setCard((c) => ({ ...c, [k]: v }));
  const add = (k: SocialKey, text: string) => {
    const next = listFrom([...(card[k] as string[]), text].join("\n")).slice(0, MAX_LIST);
    set(k, next as SocialCard[typeof k]); setTyping((t) => ({ ...t, [k]: "" }));
  };
  const toWork = () => { const h = document.querySelector<HTMLInputElement>('#account input[name="headline"]'); h?.scrollIntoView({ block: "center", behavior: "smooth" }); h?.focus({ preventScroll: true }); };
  const toLife = () => { const f = document.getElementById("cards-line"); f?.scrollIntoView({ block: "center", behavior: "smooth" }); f?.focus({ preventScroll: true }); };
  // what the chosen viewer meets, said as a chip (it was a sentence under the cards)
  const seen = viewer === "owner" ? null : work && (me.headline || me.bio) ? { ok: true, text: "Sees your work card" }
    : { ok: false, text: workShown ? "Not shown: card empty" : "Not shown: profiles kept separate" };

  return (
    <div className="grid gap-5">
      <aside aria-label="How people see your card" className="grid gap-4 min-w-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-[13px] font-semibold text-ink-2">See it as</span>
          <fieldset className="seg">
            <legend className="sr-only">See your card as</legend>
            {VIEWERS.map((o) => <label key={o.v}><input type="radio" name="cards-viewer" checked={viewer === o.v} onChange={() => setViewer(o.v)} /><span>{o.label}</span></label>)}
          </fieldset>
          {soon && seen && <span aria-live="polite" className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12.5px] font-semibold ${seen.ok ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2"}`}>{seen.ok ? <Icon name="eye" size={13} /> : <Icon name="eye-off" size={13} />}{seen.text}</span>}
          {profile && <ButtonLink href={profile} tone="line" size="sm" className="ml-auto">Open your profile</ButtonLink>}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Work profile" hue={WORK_HUE} initials={ini} picture={picture} foot={<><Button type="button" onClick={toWork} tone="line" size="sm">Edit</Button><ButtonLink href="/settings/work-card" tone="line" size="sm">Who sees each line</ButtonLink></>}>
            <div className="grid gap-0.5 min-w-0">
              <b className="text-[20px] font-[750] leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]">{name}</b>
              {(role || company) && <span className="text-[13px] text-ink-2">{[role && stateWord("role", role), company].filter(Boolean).join(" · ")}</span>}
            </div>
            {work ? <>
              {me.headline && <p className="text-[14px] font-semibold leading-[1.35]">{me.headline}</p>}
              {me.bio && <p className="text-[13.5px] text-ink-2 leading-[1.45] line-clamp-4 whitespace-pre-wrap">{me.bio}</p>}
              {!me.headline && !me.bio && <p className="text-[13px] font-semibold text-ink-3">No headline yet</p>}
            </> : <p className="text-[13px] font-semibold text-ink-3">Kept off the record</p>}
            {badges && <div className="flex flex-wrap gap-1.5 pt-1">{badges}</div>}
          </Card>

          {soon ? (
            <Card title="Pantara Life" hue={SOCIAL_HUE} initials={ini} picture={picture} locked={<a href="/life" className="inline-flex items-center h-7 px-3 rounded-full bg-surface text-[12.5px] font-bold text-[color:var(--house-ink)] hover:underline">Open Pantara Life</a>}>
              <b className="text-[20px] font-[750] leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]">{name}</b>
              <ul aria-label="What it holds" className="flex flex-wrap gap-1.5 pt-1">
                {["Building", "Looking for", "Can offer", "Outside work"].map((x) => <li key={x} className="inline-flex items-center h-7 px-3 rounded-full text-[12.5px] font-semibold text-[color:var(--house-ink)] shadow-[inset_0_0_0_1.5px_var(--house-line)]">{x}</li>)}
              </ul>
            </Card>
          ) : <Card title="Pantara Life" hue={SOCIAL_HUE} initials={ini} picture={picture}
            locked={house ? undefined : <a href="/premium" className="inline-flex items-center h-7 px-3 rounded-full bg-surface text-[12.5px] font-semibold text-ink hover:underline">Part of House</a>}
            foot={<>
              <Button type="button" onClick={toLife} tone="line" size="sm">Edit</Button>
              {(posted || (!isEmptyCard(saved) && !dirty)) && (
                <ActForm action={A.postSocialCardAction} submit={posted ? "Take it down" : "Post my social card"} tone={posted ? "line" : "dark"} follow={false} className="[&>div]:mt-0">
                  <input type="hidden" name="post" value={posted ? "no" : "yes"} />
                </ActForm>
              )}
            </>}>
            <b className="text-[20px] font-[750] leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]">{name}</b>
            {social ? <SocialFace card={social} /> : <p className="text-[13px] text-ink-3">{viewer === "owner" ? "Nothing written yet." : "Nothing for them here."}</p>}
            <p className="text-[12.5px] font-semibold text-ink-2 pt-1">{posted ? `Posted on ${postedOn}` : empty && !dirty ? "Starts switched off. Add something first." : dirty ? "Save your changes first; posting puts up what is saved." : "Only you see it. Post it when you are ready."}</p>
          </Card>}
        </div>

        {!soon && <p className="text-[12.5px] text-ink-2 leading-snug">
          {viewer === "owner" ? "Everything you wrote, including what only you see."
            : absent ? `${viewer === "member" ? "A member" : "A visitor"} does not see you on the record at all: ${!posted ? "your social card is not posted" : "nothing on your social card is for them"}${workShown ? " and your work card is empty" : " and personal profiles are kept separate (Record tab)"}.`
            : !posted ? null
            : !social ? "Nothing on your social card is for them, so they see your work card only."
            : hidden.length ? `Hidden from them: ${hidden.map((i) => i.label).join(", ")}.` : "They see everything you wrote."}
          {dirty && " This includes changes you have not saved."}
        </p>}
      </aside>

      {!soon && <div className="rounded-[20px] border border-line p-4 md:p-5 grid gap-1 max-w-[860px]">
        <h3 className="text-[15px] font-[650]">Pantara Life</h3>
        <ActForm action={A.socialCardAction} submit="Save the social card" keep tone="dark" className="grid"
          after={dirty ? <span className="text-[12.5px] font-semibold text-ink-2">Not saved yet</span> : null}>
          {SOCIAL_ITEMS.map((i) => {
            const k = i.key;
            const field = `cards-${k}`;
            return (
              <div key={k} className="grid gap-2.5 py-4 border-b border-line-2 last-of-type:border-0">
                {/* a wrap, not two columns: in a narrow card the choice drops under the label instead of crushing it to a word a line */}
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <div className="grid gap-0.5 min-w-0 flex-[1_1_180px]">
                    <label htmlFor={field} className="text-[14px] font-semibold">{i.label}</label>
                    {i.list && <span id={`${field}-hint`} className="text-[12.5px] text-ink-3">Press Enter after each one.</span>}
                  </div>
                  <fieldset className="seg seg-fill">
                    <legend className="sr-only">Who sees {i.label}</legend>
                    {AUDIENCES.map((a) => (
                      <label key={a} title={AUDIENCE_LABEL[a]}>
                        <input type="radio" name={`shown.${k}`} value={a} checked={who[k] === a} onChange={() => setWho((w) => ({ ...w, [k]: a }))} />
                        <span>{a === "anyone" && <Icon name="eye" size={13} className="mr-1" />}{a === "me" && <Icon name="eye-off" size={13} className="mr-1" />}{AUD_SHORT[a]}</span>
                      </label>
                    ))}
                  </fieldset>
                </div>
                {i.list ? (
                  <Tags id={field} label={i.label} max={i.max} items={card[k] as string[]} text={typing[k] ?? ""} name={k} value={(draft[k] as string[]).join("\n")}
                    onText={(t) => setTyping((x) => ({ ...x, [k]: t }))} onAdd={(t) => add(k, t)}
                    onRemove={(t) => set(k, (card[k] as string[]).filter((x) => x !== t) as SocialCard[typeof k])} />
                ) : (
                  <input id={field} name={k} value={(card[k] as string | null) ?? ""} maxLength={i.max} placeholder={i.hint} onChange={(e) => set(k, e.target.value as SocialCard[typeof k])}
                    className="w-full rounded-[10px] bg-surface border border-[#9b929f] px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-3 outline-none focus:border-ink focus:ring-2 focus:ring-brand" />
                )}
              </div>
            );
          })}
        </ActForm>
      </div>}
    </div>
  );
}

/** A list as tags in one box: type and press Enter (or a comma) to add, × or Backspace in the empty box to take one off; a pasted list splits. */
function Tags({ id, label, max, items, text, name, value, onText, onAdd, onRemove }: {
  id: string; label: string; max: number; items: string[]; text: string; name: string; value: string;
  onText: (t: string) => void; onAdd: (t: string) => void; onRemove: (t: string) => void;
}) {
  const full = items.length >= MAX_LIST;
  return (
    <div className="grid gap-1.5">
      <input type="hidden" name={name} value={value} />
      <div className="flex flex-wrap items-center gap-1.5 rounded-[10px] bg-surface border border-[#9b929f] p-1.5 focus-within:border-ink focus-within:ring-2 focus-within:ring-brand">
        <ul className="contents">
          {items.map((t) => (
            <li key={t} className="inline-flex items-center gap-1 h-8 pl-3 pr-1 rounded-full bg-sunk text-[13px] max-w-full">
              <span className="truncate">{t}</span>
              <button type="button" onClick={() => onRemove(t)} aria-label={`Remove ${t}`} className="grid place-items-center size-6 rounded-full hover:bg-line text-ink-2"><Icon name="x" size={12} /></button>
            </li>
          ))}
        </ul>
        {!full && <input id={id} aria-describedby={`${id}-hint`} value={text} maxLength={max} placeholder={items.length ? "Add another" : `Add to ${label.replace(/^\w/, (c) => c.toLowerCase())}`}
          onChange={(e) => { const v = e.target.value; if (/[,\n]/.test(v)) onAdd(v); else onText(v); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); if (text.trim()) onAdd(text); } // Enter adds a tag; it never sends the whole form
            else if (e.key === "Backspace" && !text && items.length) onRemove(items[items.length - 1]!);
          }}
          onBlur={() => text.trim() && onAdd(text)}
          className="flex-1 min-w-[140px] h-8 px-2 bg-transparent text-[14px] text-ink placeholder:text-ink-3" style={{ outline: "none" }} />}{/* the box draws the focus ring, so no second one inside it */}
      </div>
      {items.length > 0 && <span className="text-[12px] text-ink-3">{full ? `That is the most a list holds (${MAX_LIST}). Take one off to add another.` : `${items.length} of ${MAX_LIST}`}</span>}
    </div>
  );
}
