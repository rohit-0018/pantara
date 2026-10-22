import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { readParams } from "@/core/params";
import { PRoom, Label } from "@/ui/proto";
import { Field, Input, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { stepsFor, WHO_STEPS } from "@/modules/accounts/onboarding";
import { socialCardOf, personById } from "@/modules/accounts/queries";
import { allFields, fieldsOf, companyById, myJoinRequests, searchCompanies } from "@/modules/companies/queries";
import { onboardWorkAction, onboardLifeAction, onboardPlaceAction, skipOnboardingAction } from "@/app/_actions/onboarding";
import { WhoStep } from "@/modules/accounts/ui/onboarding/WhoStep";
import { MeStep } from "@/modules/accounts/ui/onboarding/MeStep";
import { CompanyStep } from "@/modules/accounts/ui/onboarding/CompanyStep";
import { FindStep } from "@/modules/accounts/ui/onboarding/FindStep";

import { CheckYourDetails } from "@/modules/accounts/ui/onboarding/CheckYourDetails";

export const metadata = { title: "Get started" };

/** The few questions after joining, one at a time (client call 2026-10-19, items 16 and 24). Each answer lands where it already lives. */
export default async function Start({ searchParams }: { searchParams: Promise<{ step?: string; q?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  const returnTo = sp.step ? `/start?step=${encodeURIComponent(sp.step)}` : "/start";
  if (!actor) redirect(`/enter?to=${encodeURIComponent(returnTo)}`);
  if (!actor.verified) redirect(`/verify?to=${encodeURIComponent(returnTo)}`);
  if (!actor.companyId) {
    const reqs = await myJoinRequests(actor.personId);
    if (reqs.some((r) => r.state === "pending")) redirect("/start?step=find");
    if (!sp.step || !WHO_STEPS.some((s) => s.id === sp.step)) redirect("/start?step=who");
  }
  const canCompany = !!actor.companyId && allowed(actor, "company.edit", null).ok;
  const stageSteps = stepsFor(canCompany);
  const whoStep = WHO_STEPS.find((s) => s.id === sp.step);
  // SPEC §Account · stage 1/3: a member with a company answers the questions, not how they work
  if (actor.companyId && whoStep) {
    redirect(`/start?step=${stageSteps[0]?.id ?? "work"}`);
  }
  const step = whoStep ?? stageSteps.find((s) => s.id === sp.step) ?? stageSteps[0]!;
  const at = whoStep ? 0 : Math.max(0, stageSteps.findIndex((s) => s.id === sp.step));
  const next = whoStep ? "" : stageSteps[at + 1]?.id ?? "";
  const steps = whoStep ? [] : stageSteps;
  const [card, catalogue, mine, company, myReqs, searchResults, person] = await Promise.all([
    socialCardOf(actor.personId),
    allFields(),
    actor.companyId ? fieldsOf(actor.companyId) : null,
    actor.companyId ? companyById(actor.companyId) : null,
    myJoinRequests(actor.personId),
    sp.q ? searchCompanies(sp.q) : [],
    personById(actor.personId),
  ]);
  const hidden = <input type="hidden" name="next" value={next} />;
  const submit = next ? "Next" : "Finish";
  const stepLabel = step.id === "who" ? "/start?step=who · REQUIRED" : step.id === "find" ? "/start?step=find" : step.id === "me" ? "Your details" : step.id === "company" ? "Your company" : `Step ${at + 1} of ${steps.length}`;
  const stepTitle = step.id === "who" ? "Here for yourself, or for a company?" : step.id === "find" ? "Find your company" : step.title;

  return (
    <div className="grid gap-6 pt-2 max-w-[760px]">
      <PRoom tone="dark" lit>
        <div className="grid gap-4">
          <Label tone="var(--color-oink-2)">{stepLabel}</Label>
          <h1 className="display" style={{ fontSize: "clamp(30px, 4.6vw, 52px)" }}>{stepTitle}</h1>
          <p className="text-[15px] text-oink-2 max-w-[56ch]">{step.why}</p>
          {steps.length > 0 && (
            <ol className="flex gap-2 flex-wrap" aria-label="Steps">
              {steps.map((s, i) => (
                <li key={s.id}><Link href={`/start?step=${s.id}`} aria-current={i === at ? "step" : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 h-8 text-[13px] font-semibold ${i === at ? "bg-brand text-ink" : "border border-oline text-oink hover:bg-brand-deep2"}`}>{i + 1}. {s.title}</Link></li>
              ))}
            </ol>
          )}
        </div>
      </PRoom>

      <PRoom className="grid gap-5">
        {step.id === "who" && <WhoStep />}
        {step.id === "me" && (
          <MeStep
            personName={person?.name ?? actor.personName}
            personHandle={person?.handle ?? actor.companyHandle}
            defaultCountry={person?.country}
            defaultContractLaw={person?.contract_law}
            defaultCurrency={person?.currency ?? actor.settings.currency}
            defaultTimezone={person?.timezone ?? actor.settings.timezone}
          />
        )}
        {step.id === "company" && <CompanyStep />}
        {step.id === "find" && <FindStep query={sp.q} results={searchResults} pendingRequests={myReqs} />}
        {step.id === "work" && (
          <ActForm action={onboardWorkAction} submit={submit} tone="dark" className="grid gap-5">
            {hidden}
            <fieldset className="grid gap-2">
              <legend className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5">The fields you work in</legend>
              <div className="flex flex-wrap gap-2">
                {catalogue.map((f) => (
                  <label key={f.id} className="cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-[13.5px] font-semibold has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:checked]:border-transparent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
                    <input type="checkbox" name="worked" value={f.id} defaultChecked={mine?.worked.includes(f.id)} className="sr-only" />{f.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="What you do, in a few words" hint="For example: smart-contract audits for DeFi teams."><Input name="trade" maxLength={120} defaultValue={company?.trade ?? ""} /></Field>
          </ActForm>
        )}
        {step.id === "life" && (
          <ActForm action={onboardLifeAction} submit={submit} tone="dark" className="grid gap-4">
            {hidden}
            <Field label="One line about you away from work"><Input name="line" maxLength={160} defaultValue={card?.line ?? ""} placeholder="e.g. Weekend sailor, bad chess player" /></Field>
            <Field label="Hobbies and what you enjoy" hint="One per line."><Textarea name="hobbies" rows={3} defaultValue={(card?.hobbies ?? []).join("\n")} /></Field>
            <Field label="Causes you care about" hint="One per line."><Textarea name="causes" rows={3} defaultValue={(card?.causes ?? []).join("\n")} /></Field>
          </ActForm>
        )}
        {step.id === "place" && (
          <div className="grid gap-6">
            <ActForm action={onboardPlaceAction} submit={submit} tone="dark" className="grid gap-4">
              {hidden}
              <input type="hidden" name="on" value={canCompany ? "company" : "card"} />
              <Field label={canCompany ? "Where the company is" : "Where you are"} hint="A city or a region is enough."><Input name="place" maxLength={120} defaultValue={(canCompany ? company?.location : card?.place) ?? ""} placeholder="e.g. Lisbon" /></Field>
            </ActForm>
            <CheckYourDetails
              country={person?.country}
              contractLaw={person?.contract_law}
              currency={person?.currency ?? actor.settings.currency}
              timezone={person?.timezone ?? actor.settings.timezone}
            />
          </div>
        )}
        {/* SPEC §Account · stage 1/3: who/me/company/find is required before entering the platform */}
        {!whoStep && (
          <div className="flex flex-wrap items-center gap-4 border-t border-line pt-4 text-[13.5px]">
            {next && <Link href={`/start?step=${next}`} className="underline font-semibold">Skip this question</Link>}
            <ActForm action={skipOnboardingAction} submit="Skip the rest for now" tone="line" className="[&>div]:mt-0"><span /></ActForm>
          </div>
        )}
      </PRoom>
    </div>
  );
}
