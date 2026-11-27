"use client";
// Settings · Profile, the part that moves: your name, headline and about, each with the room it has left. The card these words go on is
// drawn once, at the top of the tab (Your cards); this used to draw it a second time beside the form, with a second copy of the record's
// "show profiles" switch (client call 2026-11-26, 41:14: "We have two of the same thing. Remove one of them"). That switch lives in
// Settings → Record.
import { useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { inputClass } from "@/ui/prim";
import * as A from "@/app/_actions/settings";

type Me = { name: string | null; headline: string | null; bio: string | null };
const FIELDS = [
  { key: "name", label: "Your name", max: 120 },
  { key: "headline", label: "Headline", max: 160, placeholder: "e.g. Head of audits" },
  { key: "bio", label: "About your work", max: 2000, long: true },
] as const;

export function ProfileEditor({ me }: { me: Me }) {
  const [v, setV] = useState({ name: me.name ?? "", headline: me.headline ?? "", bio: me.bio ?? "" });
  const dirty = v.name !== (me.name ?? "") || v.headline !== (me.headline ?? "") || v.bio !== (me.bio ?? "");

  return (
    <ActForm action={A.profileAction} submit="Save profile" keep tone="dark" className="grid gap-4 min-w-0 max-w-[720px]"
      after={dirty ? <span className="text-[12.5px] font-semibold text-ink-2">Not saved yet</span> : null}>
      {FIELDS.map((f) => {
        const id = `profile-${f.key}`;
        const left = f.max - v[f.key].length;
        const props = { id, name: f.key, value: v[f.key], maxLength: f.max, "aria-describedby": `${id}-left`,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((x) => ({ ...x, [f.key]: e.target.value })) };
        return (
          <div key={f.key} className="grid gap-1.5">
            <label htmlFor={id} className="text-[13px] font-semibold text-ink-2">{f.label}</label>
            {"long" in f ? <textarea {...props} rows={6} className={`${inputClass} min-h-[140px]`} /> : <input {...props} placeholder={"placeholder" in f ? f.placeholder : undefined} className={inputClass} />}
            {/* the room left, once it is worth knowing */}
            <span id={`${id}-left`} className={`justify-self-end text-[12.5px] tabular-nums min-h-4 ${left < 20 ? "text-disputed-deep font-semibold" : "text-ink-3"}`} aria-live={left < 20 ? "polite" : undefined}>{v[f.key].length > f.max * 0.6 ? `${left} left` : ""}</span>
          </div>
        );
      })}
    </ActForm>
  );
}
