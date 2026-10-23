import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { readParams } from "@/core/params";
import { PRoom, Label } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { stepsFor, STEPS, answered, resumeAt } from "@/modules/accounts/onboarding";
import { preferencesOf, askedToJoin } from "@/modules/accounts/queries";
import { allFields } from "@/modules/companies/queries";
import { skipOnboardingAction } from "@/app/_actions/onboarding";
import { IntentStep } from "@/modules/accounts/ui/onboarding/IntentStep";
import { WhoStep } from "@/modules/accounts/ui/onboarding/WhoStep";
import { MeStep } from "@/modules/accounts/ui/onboarding/MeStep";
import { CompanyStep } from "@/modules/accounts/ui/onboarding/CompanyStep";
import { FindStep } from "@/modules/accounts/ui/onboarding/FindStep";
import { SectorsStep } from "@/modules/accounts/ui/onboarding/SectorsStep";
import { PrefsStep } from "@/modules/accounts/ui/onboarding/PrefsStep";
import { DoneStep } from "@/modules/accounts/ui/onboarding/DoneStep";
import { CheckDetails } from "@/modules/accounts/ui/onboarding/CheckDetails";
import { Lands } from "@/modules/accounts/ui/onboarding/Lands";

export const metadata = { title: "Get started" };

/** The few questions after joining, one at a time (client call 2026-10-19, items 16 and 24). Each answer lands where it already lives. */
export default async function Start({ searchParams }: { searchParams: Promise<{ step?: string; q?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/start");
  if (!actor.verified) redirect("/verify?to=/start");
  const canCompany = !!actor.companyId && allowed(actor, "company.edit", null).ok;
  const steps = stepsFor(canCompany);
  const [catalogue, wants, asked] = await Promise.all([allFields(), preferencesOf(actor.personId), actor.companyId ? true : askedToJoin(actor.personId)]);
  const done = answered(wants, !!actor.companyId || asked);
  const want = sp.step ?? resumeAt(steps, done); // no step named: the first question still unanswered, which is what "come back" means
  const branch = STEPS.find((s) => "branch" in s && s.id === want);
  const at = Math.max(0, steps.findIndex((s) => s.id === (branch ? "who" : want))); // a "who" answer's own step counts as "who"
  const step = branch ?? steps[at]!;
  if (!actor.companyId && at > steps.findIndex((s) => s.id === "who") && !asked) redirect("/start?step=who"); // "who" is the one required question
  const next = steps[at + 1]?.id ?? "";
  const asks = steps.filter((s) => s.id !== "done");
  const filled = asks.filter((s) => done.has(s.id)).length;
  const submit = next ? "Next" : "Finish";
  return (
    <div className="grid gap-6 pt-2">
      <PRoom tone="dark" lit>
        <div className="grid gap-4">
          <Label tone="var(--color-oink-2)">Step {at + 1} of {steps.length} · {step.title}</Label>
          <h1 className="display" style={{ fontSize: "clamp(30px, 4.6vw, 52px)" }}>{step.title}</h1>
          <p className="text-[15px] text-oink-2 max-w-[60ch]">{step.why}</p>
          <div className="grid gap-2 max-w-[720px]">
            <div className="h-2 rounded-full bg-brand-deep2 overflow-hidden" role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuemax={asks.length} aria-valuenow={filled}>
              <span className="block h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${(filled / asks.length) * 100}%` }} />
            </div>
            <p className="text-[13px] text-oink-2">{filled === asks.length ? "Every question answered. Change any of them in Settings." : `${filled} of ${asks.length} answered. Leave now and you come back to the first question still unanswered.`}</p>
          </div>
          <ol className="flex gap-2 flex-wrap" aria-label="Steps">
            {steps.map((s, i) => (
              <li key={s.id}><Link href={`/start?step=${s.id}`} aria-current={i === at ? "step" : undefined}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 h-8 text-[13px] font-semibold ${i === at ? "bg-brand text-ink" : "border border-oline text-oink hover:bg-brand-deep2"}`}>{done.has(s.id) ? <span aria-label="answered">✓</span> : `${i + 1}.`} {s.title}</Link></li>
            ))}
          </ol>
        </div>
      </PRoom>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] items-start">
      <PRoom className="grid gap-5 ob-form">
        {step.id === "intent" && <IntentStep next={next} submit={submit} had={wants} />}
        {step.id === "who" && (actor.companyId ? <p className="text-[14px]">You act as <b>{actor.companyName}</b> already; add another company from Settings.</p> : <WhoStep />)}
        {step.id === "me" && <MeStep personId={actor.personId} />}
        {step.id === "company" && <CompanyStep />}
        {step.id === "find" && <FindStep q={sp.q} actor={actor} />}
        {step.id === "sectors" && <SectorsStep next={next} submit={submit} had={wants} fields={catalogue} />}
        {step.id === "prefs" && <PrefsStep next={next} submit={submit} had={wants} currency={actor.settings.currency} />}
        {step.id === "done" && <DoneStep had={wants} actor={actor} checkDetails={<CheckDetails personId={actor.personId} />} />}
        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-4 text-[13.5px]">
          {next && !step.required && <Link href={`/start?step=${next}`} className="underline font-semibold text-ink-2">Skip this question</Link>}
          {!["intent", "who", "done"].includes(step.id) && <ActForm action={skipOnboardingAction} submit="Skip the rest for now" tone="line" className="[&>div]:mt-0"><span /></ActForm>}
        </div>
      </PRoom>
      <Lands steps={steps} at={branch ? branch.id : step.id} done={done} />
      </div>
    </div>
  );
}
