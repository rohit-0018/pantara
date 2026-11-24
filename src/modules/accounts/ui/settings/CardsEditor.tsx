"use client";
// Settings · Your cards, the part that moves (fix 2026-10-22): the social card written beside the card people actually meet, drawn with the
// record's own PersonCard from what is typed, as a member, a signed-out visitor or you would see it (readableItems, the server's own filter).
// Lists are tags, added with Enter or a comma and taken off with their ×; each item has one three-way "who sees it". The form still posts
// what socialCardAction reads: each list as lines, each audience as shown.<item>.
import { useMemo, useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { Icon } from "@/ui/icons";
import { PersonCard } from "@/modules/records/ui/record/PersonCard";
import * as A from "@/app/_actions/settings";
import { SOCIAL_ITEMS, AUDIENCES, AUDIENCE_LABEL, MAX_LIST, audiences, isEmptyCard, listFrom, readableItems, type Audience, type SocialCard, type SocialKey } from "../../cards";

type Viewer = "member" | "guest" | "owner";
const VIEWERS: { v: Viewer; label: string }[] = [{ v: "member", label: "A member" }, { v: "guest", label: "Signed out" }, { v: "owner", label: "You" }];
const AUD_SHORT: Record<Audience, string> = { anyone: "Anyone", members: "Members", me: "Only me" };
const ITEM_LABEL = Object.fromEntries(SOCIAL_ITEMS.map((i) => [i.key, i.label])) as Record<SocialKey, string>;

const same = (a: SocialCard, b: SocialCard) => SOCIAL_ITEMS.every((i) => JSON.stringify(a[i.key] ?? null) === JSON.stringify(b[i.key] ?? null));
const filled = (v: SocialCard[SocialKey]) => Array.isArray(v) ? v.length > 0 : !!v;

export function CardsEditor({ me, role, saved, shown, postedOn, workShown }: {
  me: { name: string | null; headline: string | null; bio: string | null }; role: string | null;
  saved: SocialCard; shown: unknown; /** the day it went up, already in the person's own date format; null while only they see it */ postedOn: string | null; workShown: boolean;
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
  const items = viewer === "owner" || posted ? readableItems(draft, who, viewer) : {};
  const social = Object.keys(items).length ? items : null;
  const hidden = SOCIAL_ITEMS.filter((i) => filled(draft[i.key]) && !(i.key in items));
  // others read the work side only where the company attaches personal profiles (records/queries profilesFor); you always see your own
  const work = viewer === "owner" || workShown;
  const person = { id: "me", name: me.name, role: role ?? "", headline: work ? me.headline : null, bio: work ? me.bio : null, social };
  // and a person with nothing they may read is left off the record altogether
  const absent = viewer !== "owner" && !social && !(work && (me.headline || me.bio));

  const set = <K extends SocialKey>(k: K, v: SocialCard[K]) => setCard((c) => ({ ...c, [k]: v }));
  const add = (k: SocialKey, text: string) => {
    const next = listFrom([...(card[k] as string[]), text].join("\n")).slice(0, MAX_LIST);
    set(k, next as SocialCard[typeof k]); setTyping((t) => ({ ...t, [k]: "" }));
  };
  const toWork = () => { const h = document.querySelector<HTMLInputElement>('#account input[name="headline"]'); h?.scrollIntoView({ block: "center", behavior: "smooth" }); h?.focus({ preventScroll: true }); };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] items-start">
      {/* the card people meet: first on a phone, beside the form (and staying in view) on a wide screen */}
      <aside aria-label="How people see your card" className="lg:order-2 lg:sticky lg:top-[88px] grid gap-3 rounded-[24px] bg-sunk p-4 md:p-5 min-w-0">
        <div className="grid gap-2">
          <span className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">See it as</span>
          <fieldset className="seg seg-fill">
            <legend className="sr-only">See your card as</legend>
            {VIEWERS.map((o) => <label key={o.v}><input type="radio" name="cards-viewer" checked={viewer === o.v} onChange={() => setViewer(o.v)} /><span>{o.label}</span></label>)}
          </fieldset>
        </div>
        <PersonCard key={`${viewer}-${!!social}`} p={person} showRole={!!role} startSocial={!!social} />
        <p className="text-[12.5px] text-ink-2 leading-snug">
          {viewer === "owner" ? "Everything you wrote, including what only you see."
            : absent ? `${viewer === "member" ? "A member" : "A visitor"} does not see you on the record at all: ${!posted ? "your social card is not posted" : "nothing on your social card is for them"}${workShown ? " and your work card is empty" : " and personal profiles are kept separate (Record tab)"}.`
            : !posted ? `Not posted yet, so ${viewer === "member" ? "a member" : "a visitor"} sees your work card only, with nothing to flip to.`
            : !social ? "Nothing on your social card is for them, so they see your work card only."
            : hidden.length ? `Hidden from them: ${hidden.map((i) => i.label).join(", ")}.` : "They see everything you wrote."}
          {dirty && " This preview includes changes you have not saved."}
        </p>
        <div className="grid gap-2.5 border-t border-line pt-3">
          <div className="flex items-center gap-2 text-[13px] font-semibold">
            <span className={`inline-block w-[3px] h-[11px] rounded-[2px] shrink-0 ${posted ? "bg-verified" : "bg-ink-3"}`} aria-hidden />
            {posted ? `Social · posted on ${postedOn}` : "Social · only you"}
          </div>
          <p className="text-[12.5px] text-ink-2">{posted ? "People can flip your card, and each item shows to the people chosen for it." : empty && !dirty ? "Starts switched off. Add something first." : dirty ? "Save your changes first; posting puts up what is saved." : "Only you see it. Post it when you are ready."}</p>
          {(posted || (!isEmptyCard(saved) && !dirty)) && (
            <ActForm action={A.postSocialCardAction} submit={posted ? "Take it down" : "Post my social card"} tone={posted ? "line" : "dark"} follow={false} className="[&>div]:mt-0">
              <input type="hidden" name="post" value={posted ? "no" : "yes"} />
            </ActForm>
          )}
        </div>
      </aside>

      <div className="grid gap-4 min-w-0">
        <div className="rounded-[20px] border border-line p-4 md:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="grid gap-0.5 min-w-0">
            <span className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">Work side</span>
            <span className="text-[14px] min-w-0">{!workShown && <span className="text-ink-2">Not on the record: personal profiles are kept separate. </span>}{me.headline || me.bio ? <><b>{me.headline ?? "No headline"}</b>{me.bio && <span className="text-ink-2"> · about you written</span>}</> : <span className="text-ink-2">No headline or about yet. Everyone sees this side first.</span>}</span>
          </div>
          <button type="button" onClick={toWork} className="shrink-0 inline-flex items-center h-9 px-3.5 rounded-full border border-line bg-surface text-[13px] font-semibold hover:bg-sunk">Edit in Profile</button>
        </div>

        <div className="rounded-[20px] border border-line p-4 md:p-5 grid gap-1">
          <span className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">Social side</span>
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
                      <span id={`${field}-hint`} className="text-[12.5px] text-ink-3">{i.list ? `${i.hint.replace("One per line.", "")}Press Enter after each one.`.trim() : i.hint}</span>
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
                    <input id={field} name={k} aria-describedby={`${field}-hint`} value={(card[k] as string | null) ?? ""} maxLength={i.max} onChange={(e) => set(k, e.target.value as SocialCard[typeof k])}
                      className="w-full rounded-[10px] bg-surface border border-[#9b929f] px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-3 outline-none focus:border-ink focus:ring-2 focus:ring-brand" />
                  )}
                </div>
              );
            })}
          </ActForm>
        </div>
      </div>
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
