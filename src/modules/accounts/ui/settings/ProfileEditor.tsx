"use client";
// Settings · Profile, the part that moves: your name, headline and about, each with the room it has left. The card these words go on is
// drawn once, at the top of the tab (Your cards); this used to draw it a second time beside the form, with a second copy of the record's
// "show profiles" switch (client call 2026-11-26, 41:14: "We have two of the same thing. Remove one of them"). That switch lives in
// Settings → Record. 2026-12-08 (Kirill: "finish up the profile front end"): the parts of a profile Pantara does not store yet (skills,
// roles before Pantara, a gallery) sit under the form as their own cards, switched off with a Coming soon chip, so nothing pretends to save.
import { useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { Icon } from "@/ui/icons";
import { Button, inputClass } from "@/ui/prim";
import * as A from "@/app/_actions/settings";
import { FOOT } from "./SettingsRoom";

type Me = { name: string | null; headline: string | null; bio: string | null };
const FIELDS = [
  { key: "name", label: "Your name", max: 120 },
  { key: "headline", label: "Headline", max: 160, placeholder: "e.g. Head of audits" },
  { key: "bio", label: "About", max: 2000, long: true },
] as const;

export function ProfileEditor({ me }: { me: Me }) {
  const [v, setV] = useState({ name: me.name ?? "", headline: me.headline ?? "", bio: me.bio ?? "" });
  const dirty = v.name !== (me.name ?? "") || v.headline !== (me.headline ?? "") || v.bio !== (me.bio ?? "");

  return (
    <ActForm action={A.profileAction} submit="Save profile" keep tone="dark" className={`grid gap-x-4 gap-y-1 min-w-0 max-w-[860px] md:grid-cols-2 ${FOOT}`}
      after={dirty ? <span className="text-[12.5px] font-semibold text-ink-2">Not saved yet</span> : null}>
      {FIELDS.map((f) => {
        const id = `profile-${f.key}`;
        const left = f.max - v[f.key].length;
        const props = { id, name: f.key, value: v[f.key], maxLength: f.max, "aria-describedby": `${id}-left`,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((x) => ({ ...x, [f.key]: e.target.value })) };
        return (
          <div key={f.key} className={`grid gap-1.5 min-w-0 ${"long" in f ? "md:col-span-2" : ""}`}>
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

const SOON = <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[12px] font-bold bg-[color:var(--house-room)] text-[color:var(--house-ink)]">Coming soon</span>;

/** One part of the profile that waits on Pantara: its name, Coming soon, and its controls switched off. */
function Soon({ title, icon, children, className }: { title: string; icon: React.ComponentProps<typeof Icon>["name"]; children: React.ReactNode; className?: string }) {
  return (
    <fieldset disabled aria-label={`${title}, coming soon`} className={`grid gap-3.5 content-start rounded-[20px] p-4 md:p-5 shadow-[inset_0_0_0_1px_var(--color-line)] min-w-0 ${className ?? ""}`}>
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="grid place-items-center size-9 rounded-[11px] bg-sunk text-ink-2"><Icon name={icon} size={16} /></span>
        <h3 className="text-[15px] font-[650] text-ink">{title}</h3>
        <span className="ml-auto">{SOON}</span>
      </div>
      <div className="grid gap-3 opacity-60">{children}</div>
    </fieldset>
  );
}

/** The parts of a profile the person page shows as samples until Pantara stores them: skills, roles before Pantara and a gallery. */
export function ProfileSoon() {
  return (
    <div className="grid gap-4 lg:grid-cols-2 min-w-0">
      {/* PLACEHOLDER (backend): no per-person skills column or act; the profile shows sample skills */}
      <Soon title="Skills" icon="tag">
        <div className="flex flex-wrap items-center gap-1.5 rounded-[10px] border border-line p-1.5">
          {["Code review", "Client workshops"].map((s) => <span key={s} className="inline-flex items-center h-8 px-3 rounded-full bg-sunk text-[13px]">{s}</span>)}
          <input aria-label="Skill" placeholder="Add a skill" className="flex-1 min-w-[120px] h-8 px-2 bg-transparent text-[14px] placeholder:text-ink-3" />
        </div>
      </Soon>
      {/* PLACEHOLDER (backend): no table or act for roles before Pantara; the profile's track record shows sample rows */}
      <Soon title="Track record" icon="work">
        <div className="grid gap-2 grid-cols-2">
          <input aria-label="Role" placeholder="Role" className={inputClass} />
          <input aria-label="Where" placeholder="Company" className={inputClass} />
          <input aria-label="Years" placeholder="2021 to 2024" className={`${inputClass} col-span-2`} />
        </div>
        <Button type="button" tone="line" size="sm" className="justify-self-start"><Icon name="plus" size={13} />Add a role</Button>
      </Soon>
      {/* PLACEHOLDER (backend): pictures for a person are not stored (no files kind or act for a gallery); the profile shows the house's own */}
      <Soon title="Gallery" icon="folder" className="lg:col-span-2">
        <ul className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="grid place-items-center aspect-[4/3] rounded-[14px] border border-dashed border-line text-ink-3"><Icon name="plus" size={16} /></li>
          ))}
        </ul>
        <Button type="button" tone="line" size="sm" className="justify-self-start"><Icon name="plus" size={13} />Add pictures</Button>
      </Soon>
    </div>
  );
}
