// Stage 4 · sectors, asked by what the person ticked on Stage 2 (Kirill 2026-10-21); nothing ticked asks the doer's question.
import { ActForm } from "@/ui/ActForm";
import { Field, Textarea } from "@/ui/prim";
import { SUBSECTORS, FUND_STAGES } from "../../wants";
import { Tick, Ticks } from "./Tick";
import { onboardSectorsAction } from "@/app/_actions/onboarding-wants";

type Had = { intents: string[]; sectors: string[]; subsectors: string[]; need_note: string | null; fund_stages: string[]; fund_industries: string[] } | null;

export function SectorsStep({ next, submit, had, fields }: { next: string; submit: string; had: Had; fields: { id: string; name: string }[] }) {
  const ticked = new Set(had?.intents ?? []);
  const does = ticked.has("do") || !(ticked.has("need") || ticked.has("fund"));
  return (
    <ActForm action={onboardSectorsAction} submit={submit} tone="dark" className="grid gap-6">
      <input type="hidden" name="next" value={next} />
      {(does || ticked.has("need")) && <input type="hidden" name="shown" value="sectors" />}
      {(does || ticked.has("need")) && (
        <fieldset className="grid gap-3">
          <legend className="text-[17px] font-bold mb-1">{does ? "What sectors do you work in?" : "What do you need to get done?"}</legend>
          <p className="text-[13px] text-ink-3">Tick a sector to see its parts.</p>
          {fields.map((f) => (
            <div key={f.id} className="grid gap-2">
              <input type="checkbox" id={`sector-${f.id}`} name="sectors" value={f.id} defaultChecked={had?.sectors.includes(f.id)} className="peer sr-only" />
              <label htmlFor={`sector-${f.id}`} className="w-fit cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-[13.5px] font-semibold peer-checked:bg-brand-deep peer-checked:text-oink peer-checked:border-transparent peer-focus-visible:ring-2 peer-focus-visible:ring-brand">{f.name}</label>
              <div className="hidden peer-checked:flex flex-wrap gap-2 pl-4">
                {(SUBSECTORS[f.id] ?? []).map((s) => <Tick key={s} name="subsectors" value={`${f.id}:${s}`} label={s} on={had?.subsectors.includes(`${f.id}:${s}`)} />)}
              </div>
            </div>
          ))}
        </fieldset>
      )}
      {ticked.has("need") && (
        <>
          <input type="hidden" name="shown" value="need" />
          <Field label="In a sentence, what do you need done?" hint="For example: an audit of two contracts before launch."><Textarea name="need_note" rows={2} maxLength={300} defaultValue={had?.need_note ?? ""} /></Field>
        </>
      )}
      {ticked.has("fund") && (
        <div className="grid gap-4">
          <input type="hidden" name="shown" value="fund" />
          <h2 className="text-[17px] font-bold">What do you like to fund?</h2>
          <Ticks legend="What stage of companies">{FUND_STAGES.map((s) => <Tick key={s} name="fund_stages" value={s} label={s} on={had?.fund_stages.includes(s)} />)}</Ticks>
          <Ticks legend="What industries, Web3 and Web2">{fields.map((f) => <Tick key={f.id} name="fund_industries" value={f.id} label={f.name} on={had?.fund_industries.includes(f.id)} />)}</Ticks>
        </div>
      )}
    </ActForm>
  );
}
