"use client";
// Starting a business check (Checklist 25): the site, and one press. Says first whether this one is free.
import { ActForm } from "@/ui/ActForm";
import { Field, Input } from "@/ui/prim";
import { businessCheckAction } from "@/app/_actions/seo";

export function CheckStart({ site, free, included, plan, gate }: { site: string | null; free: boolean; included: boolean; plan: string; gate: { ok: true } | { ok: false; why: string } }) {
  if (!free && !included) return <p className="text-[13.5px] text-ink-2">Your free business check is used. More checks are part of House; {plan} does not include them. <a href="/premium#plan-house" className="underline underline-offset-2">See House</a></p>;
  return (
    <ActForm action={businessCheckAction} submit={free ? "Run my free check" : "Run a check"} gate={gate} busy="Starting the check" className="grid gap-3 max-w-[560px]">
      <Field label="Your website" hint={free ? "Free, once: the website, the Google listing and reviews, and what AI assistants say about you." : "The website, the Google listing and reviews, and what AI assistants say about you."}>
        <Input name="site" defaultValue={site ?? ""} placeholder="yourbusiness.co.uk" required maxLength={300} inputMode="url" autoComplete="url" />
      </Field>
    </ActForm>
  );
}
