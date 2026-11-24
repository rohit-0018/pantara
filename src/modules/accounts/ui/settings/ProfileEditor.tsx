"use client";
// Settings · Profile, the part that moves (fix 2026-10-22): your name, headline and about written beside your work card as the record draws
// it (the record's own PersonCard), each with the room it has left, and a plain line on whether the record shows it at all: the work side is
// read only where the company attaches personal profiles (records/queries profilesFor), and that switch is here too for whoever may set it.
import { useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { InstantForm } from "@/ui/InstantForm";
import { Switch } from "@/ui/Switch";
import { inputClass } from "@/ui/prim";
import { PersonCard } from "@/modules/records/ui/record/PersonCard";
import * as A from "@/app/_actions/settings";
import { attachProfileAction } from "@/app/_actions/records";

type Me = { name: string | null; headline: string | null; bio: string | null };
const FIELDS = [
  { key: "name", label: "Your name", max: 120, hint: "As people should read it on every card and message." },
  { key: "headline", label: "Headline", max: 160, hint: "What you do, in a line.", placeholder: "e.g. Head of audits" },
  { key: "bio", label: "About your work", max: 2000, hint: "A few sentences: what you are good at and what you have done.", long: true },
] as const;

export function ProfileEditor({ me, role, record }: {
  me: Me; role: string | null;
  /** the record this card is read on; null with no company */
  record: { handle: string; solo: boolean; attached: boolean; canSwitch: boolean } | null;
}) {
  const [v, setV] = useState({ name: me.name ?? "", headline: me.headline ?? "", bio: me.bio ?? "" });
  const dirty = v.name !== (me.name ?? "") || v.headline !== (me.headline ?? "") || v.bio !== (me.bio ?? "");
  const shownOn = record?.attached ?? false;
  const person = { id: "me", name: v.name.trim() || null, role: role ?? "", headline: v.headline.trim() || null, bio: v.bio.trim() || null, social: null };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] items-start">
      <aside aria-label="Your work card" className="lg:order-2 lg:sticky lg:top-[88px] grid gap-3 rounded-[24px] bg-sunk p-4 md:p-5 min-w-0">
        <span className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">Your work card</span>
        <PersonCard p={person} showRole={!!role} />
        {!person.headline && !person.bio && <p className="text-[12.5px] text-ink-2">Only your name shows until you add a headline or a few words about your work.</p>}
        {record && (
          <div className="grid gap-2.5 border-t border-line pt-3">
            <div className="flex items-center gap-2 text-[13px] font-semibold">
              <span aria-hidden className={`inline-block w-[3px] h-[11px] rounded-[2px] shrink-0 ${shownOn ? "bg-verified" : "bg-ink-3"}`} />
              {shownOn ? `Shown on ${record.solo ? "your record" : `@${record.handle}'s record`}` : `Not on ${record.solo ? "your record" : `@${record.handle}'s record`}`}
            </div>
            <p className="text-[12.5px] text-ink-2">
              {shownOn ? "Anyone who can open the record reads your headline and about on this card."
                : `${record.solo ? "Your personal profile is" : "Personal profiles are"} kept separate, so the record shows only your name${record.solo ? "" : " and role"} and your social card if you post one.`}
              {!record.canSwitch && !shownOn && " An owner or manager can change that."}
            </p>
            {record.canSwitch && (
              <InstantForm action={attachProfileAction} className="flex items-center gap-3 flex-wrap">
                <label className="flex items-center gap-3 text-[13.5px] font-semibold">
                  <Switch name="on" label={record.solo ? "Show your personal profile on your record" : "Show personal profiles alongside the company record"} defaultChecked={shownOn} />
                  {record.solo ? "Show it on my record" : "Show profiles on the record"}
                </label>
              </InstantForm>
            )}
          </div>
        )}
      </aside>

      <ActForm action={A.profileAction} submit="Save profile" keep tone="dark" className="grid gap-4 min-w-0"
        after={dirty ? <span className="text-[12.5px] font-semibold text-ink-2">Not saved yet</span> : null}>
        {FIELDS.map((f) => {
          const id = `profile-${f.key}`;
          const left = f.max - v[f.key].length;
          const props = { id, name: f.key, value: v[f.key], maxLength: f.max, "aria-describedby": `${id}-hint`,
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((x) => ({ ...x, [f.key]: e.target.value })) };
          return (
            <div key={f.key} className="grid gap-1.5">
              <label htmlFor={id} className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">{f.label}</label>
              {"long" in f ? <textarea {...props} rows={6} className={`${inputClass} min-h-[140px]`} /> : <input {...props} placeholder={"placeholder" in f ? f.placeholder : undefined} className={inputClass} />}
              <span id={`${id}-hint`} className="flex justify-between gap-3 text-[12.5px] text-ink-3">
                <span>{f.hint}</span>
                {/* the room left, once it is worth knowing */}
                <span className={`shrink-0 tabular-nums ${left < 20 ? "text-disputed-deep font-semibold" : ""}`} aria-live={left < 20 ? "polite" : undefined}>{v[f.key].length > f.max * 0.6 ? `${left} left` : ""}</span>
              </span>
            </div>
          );
        })}
      </ActForm>
    </div>
  );
}
