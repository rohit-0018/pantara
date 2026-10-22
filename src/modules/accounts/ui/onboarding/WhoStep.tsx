// Stage 3, the one required question: for yourself or for a company (Kirill 2026-10-21, his option texts as written)
import { ActForm } from "@/ui/ActForm";
import { onboardWhoAction } from "@/app/_actions/onboarding-who";

export const WHO_OPTIONS = [
  { id: "me", label: "Just me", says: "You'll work and get paid as yourself." },
  { id: "company", label: "A company — I'm setting it up on Pantara", says: "You'll be its owner. You can add colleagues later, each with their own login." },
  { id: "find", label: "A company that's already on Pantara", says: "Ask whoever runs it to add you. Your own account stays yours." },
] as const;

export function WhoStep() {
  return (
    <ActForm action={onboardWhoAction} submit="Next" tone="dark" className="grid gap-4">
      <fieldset className="grid gap-2.5">
        <legend className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5">Are you here for yourself, or for a company?</legend>
        {WHO_OPTIONS.map((o) => (
          <label key={o.id} className="cursor-pointer flex items-start gap-3 rounded-[20px] px-4 py-4 bg-sunk text-ink transition-colors has-[:checked]:bg-brand-deep has-[:checked]:text-oink">
            <input type="radio" name="who" value={o.id} required className="tick-box mt-0.5" />
            <span className="grid gap-0.5"><span className="font-semibold text-[15px]">{o.label}</span><span className="text-[13px] opacity-80">{o.says}</span></span>
          </label>
        ))}
      </fieldset>
    </ActForm>
  );
}
