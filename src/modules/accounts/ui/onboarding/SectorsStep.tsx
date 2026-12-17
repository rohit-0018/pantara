// Question 3 · your industry or your fields of work (client checklist, item 80.3), asked by what the person ticked on question 2: an owner
// gives the business's industry (one main sub-bracket and up to two more, item 73), a worker up to five fields of work (item 76), an
// investor the industries they back. Nothing ticked asks the worker's question, as before. Both lists are data (0166).
import { ActForm } from "@/ui/ActForm";
import { Field, Textarea } from "@/ui/prim";
import { IndustryPicker, FieldPicker } from "@/ui/TaxonomyPickers";
import { MAX_WORK_FIELDS, MAX_MORE_INDUSTRIES } from "@/core/industries";
import type { FieldTree, IndustryTree } from "@/core/industry-reads";
import { rolesOf } from "../../wants";
import { Tick, Ticks } from "./Tick";
import { onboardSectorsAction } from "@/app/_actions/onboarding-wants";

type Had = { intents: string[]; sectors: string[]; need_note: string | null; fund_industries: string[]; industries?: string[]; industry_other?: string | null } | null;

export function SectorsStep({ next, submit, had, fields, industries, company }: { next: string; submit: string; had: Had; fields: FieldTree; industries: IndustryTree;
  /** the company's industry as it stands, when the person may edit it */ company?: { main: string | null; more: string[]; other: string | null; filedAs: string | null } | null }) {
  const role = rolesOf(had?.intents ?? []);
  const main = company?.main ?? had?.industries?.[0] ?? null;
  const more = company?.more ?? had?.industries?.slice(1) ?? [];
  return (
    <ActForm action={onboardSectorsAction} submit={submit} tone="dark" className="grid gap-7">
      <input type="hidden" name="next" value={next} />
      {role.owner && (
        <section className="grid gap-3">
          <input type="hidden" name="shown" value="industry" />
          <h2 className="text-[17px] font-bold">What industry is your business in?</h2>
          <p className="text-[13px] text-ink-3">Pick the closest. It decides which Studio templates you see first and who finds you in the Directory.</p>
          <IndustryPicker tree={industries} main={main} more={more} other={company?.other ?? had?.industry_other ?? null} filedAs={company?.filedAs ?? null} max={MAX_MORE_INDUSTRIES} />
        </section>
      )}
      {role.owner && (
        <>
          <input type="hidden" name="shown" value="need" />
          <Field label="In a sentence, what do you need done?" hint="For example: a fit-out and a website before we open in March."><Textarea name="need_note" rows={2} maxLength={300} defaultValue={had?.need_note ?? ""} /></Field>
        </>
      )}
      {role.worker && (
        <section className="grid gap-3">
          <input type="hidden" name="shown" value="sectors" />
          <h2 className="text-[17px] font-bold">What work do you do?</h2>
          <FieldPicker tree={fields} name="sectors" picked={had?.sectors ?? []} max={MAX_WORK_FIELDS} legend="Your fields of work" />
        </section>
      )}
      {role.investor && (
        <section className="grid gap-3">
          <input type="hidden" name="shown" value="fund" />
          <h2 className="text-[17px] font-bold">What industries do you back?</h2>
          <Ticks legend="Pick any; none means every industry">{industries.map((b) => <Tick key={b.id} name="fund_industries" value={b.id} label={b.name} on={had?.fund_industries.includes(b.id)} />)}</Ticks>
        </section>
      )}
    </ActForm>
  );
}
