import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { readParams } from "@/core/params";
import { ActForm } from "@/ui/ActForm";
import { Mark } from "@/ui/Mark";
import { stepsFor, STEPS, READS, answered, resumeAt, important } from "@/modules/accounts/onboarding";
import { preferencesOf, askedToJoin, onboardedAt, linksOf } from "@/modules/accounts/queries";
import { industriesOf } from "@/modules/companies/queries";
import { fieldTree, industryTree } from "@/core/industry-reads";
import { loginProvider } from "@/core/ports/login";
import { skipOnboardingAction } from "@/app/_actions/onboarding";
import { signOutAction } from "@/app/_actions/auth";
import { IntentStep } from "@/modules/accounts/ui/onboarding/IntentStep";
import { WhoStep } from "@/modules/accounts/ui/onboarding/WhoStep";
import { MeStep } from "@/modules/accounts/ui/onboarding/MeStep";
import { CompanyStep } from "@/modules/accounts/ui/onboarding/CompanyStep";
import { FindStep } from "@/modules/accounts/ui/onboarding/FindStep";
import { SectorsStep } from "@/modules/accounts/ui/onboarding/SectorsStep";
import { PrefsStep } from "@/modules/accounts/ui/onboarding/PrefsStep";
import { LinksStep } from "@/modules/accounts/ui/onboarding/LinksStep";
import { DoneStep } from "@/modules/accounts/ui/onboarding/DoneStep";
import { CheckDetails } from "@/modules/accounts/ui/onboarding/CheckDetails";
import { WizardFrame } from "@/modules/accounts/ui/onboarding/WizardFrame";
import { SuggestedRooms } from "@/modules/societies/ui/Suggested";

export const metadata = { title: "Get started" };

/** The few questions after joining, one at a time, as a wizard over the app (client call 2026-10-19, items 16 and 24; Rohit 2026-10-24):
 *  the required question first, with no Skip and no close until it is answered; then the optional ones, each with Skip. Every member page
 *  opens here until the questions are finished or skipped (the member template), and a refresh lands on the same unanswered question. */
export default async function Start({ searchParams }: { searchParams: Promise<{ step?: string; q?: string; login?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/start");
  if (!actor.verified) redirect("/verify?to=/start");
  const canCompany = !!actor.companyId && allowed(actor, "company.record", null).ok;
  const steps = stepsFor(canCompany);
  const [fields, industries, wants, asked, finished, links, ours] = await Promise.all([fieldTree(), industryTree(), preferencesOf(actor.personId), actor.companyId ? true : askedToJoin(actor.personId), onboardedAt(actor.personId), linksOf(actor.personId), canCompany ? industriesOf(actor.companyId!) : null]);
  const done = answered(wants, !!actor.companyId || asked, links.links.length > 0);
  const company = ours ? { main: ours.main?.id ?? null, more: ours.more.map((m) => m.id), other: ours.note?.words ?? null, filedAs: ours.note?.filed_name ?? null } : null;
  const want = sp.step ?? resumeAt(steps, done); // no step named: the first question still unanswered, which is what "come back" means
  const branch = STEPS.find((s) => "branch" in s && s.id === want);
  const at = Math.max(0, steps.findIndex((s) => s.id === (branch ? "who" : want))); // a "who" answer's own step counts as "who"
  const step = branch ?? steps[at]!;
  const imp = important(done);
  if (imp && at > steps.findIndex((s) => s.id === "who")) redirect("/start?step=who"); // "who" is the one required question
  const next = steps[at + 1]?.id ?? "";
  const asks = steps.filter((s) => s.id !== "done");
  const filled = asks.filter((s) => done.has(s.id)).length;
  const submit = next ? "Next" : "Finish";
  const optional = !imp && !("required" in step && step.required) && !(branch && imp);
  const closeHref = finished ? "/settings#preferences" : undefined; // after the questions were finished, the wizard is a place to change an answer
  const pct = Math.round((filled / asks.length) * 100);
  return (
    <WizardFrame step={step.id} closable={!imp} closeHref={closeHref} labelledBy="wiz-title">
      <div className="wiz-panel grid md:grid-cols-[minmax(240px,300px)_minmax(0,1fr)] rounded-[32px] overflow-hidden">
        <aside className="wiz-rail relative bg-brand-deep text-oink px-6 py-6 md:px-7 md:py-8 grid content-start gap-6">
          <div className="flex items-center gap-2.5"><Mark size={26} /><span className="font-display font-[800] tracking-[-0.03em] text-[17px]">Getting started</span></div>
          <div className="grid gap-2">
            <div className="flex items-baseline justify-between text-[12.5px] text-oink-2"><span>{filled} of {asks.length} answered</span><span className="tabular-nums">{pct}%</span></div>
            <div className="wiz-bar h-2.5 rounded-full bg-brand-deep2 overflow-hidden" style={{ "--n": asks.length } as React.CSSProperties} role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuemax={asks.length} aria-valuenow={filled}>
              <span className="wiz-bar-fill block h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <ol className="grid gap-1 max-md:flex max-md:overflow-x-auto max-md:-mx-1 max-md:px-1" aria-label="Questions">
            {steps.map((s, i) => {
              const here = i === at; const tick = done.has(s.id);
              const reach = !here && (!imp || s.id === "who"); // nothing past the required question opens until it is answered
              const body = (
                <>
                  <span aria-hidden className={`wiz-dot grid place-items-center size-7 shrink-0 rounded-full text-[12px] font-bold ${here ? "bg-brand text-[#1b1420]" : tick ? "bg-oink text-brand-deep" : "border border-oline text-oink-2"}`}>{tick && !here ? "✓" : i + 1}</span>
                  <span className={`grid min-w-0 ${here ? "max-md:sr-only" : "max-md:hidden"}`}> {/* a phone shows the six dots, all in view: the title is the heading right under them, and stays here for a screen reader */}
                    <span className={`text-[14px] font-semibold md:truncate ${here ? "text-oink" : "text-oink-2"}`}>{s.title}</span>
                    {"required" in s && s.required && <span className="text-[12px] text-brand font-semibold">{tick ? "Answered" : "Needs an answer"}</span>}
                  </span>
                </>
              );
              const cls = `flex items-center gap-3 rounded-[16px] max-md:px-1.5 px-2.5 py-2 whitespace-nowrap md:whitespace-normal ${here ? "bg-brand-deep2" : reach ? "hover:bg-brand-deep2" : "opacity-50"}`;
              return <li key={s.id} className="max-md:shrink-0">{reach ? <Link href={`/start?step=${s.id}`} className={cls}>{body}</Link> : <span className={cls} aria-current={here ? "step" : undefined} aria-disabled={!here || undefined}>{body}</span>}</li>;
            })}
          </ol>
          <div className="grid gap-3 text-[12.5px] text-oink-2 md:mt-auto">
            <p className="max-md:hidden">{imp ? "Answer this one to open the rest. Leave now and you come back to it." : "Leave now and you come back to the first question still unanswered."}</p>
            <form action={signOutAction}><button type="submit" className="underline underline-offset-2 hover:text-oink">Log out</button></form>
          </div>
        </aside>

        <section className="wiz-main relative bg-surface text-ink px-6 py-7 md:px-10 md:py-10 grid content-start gap-6 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <span className="text-[12.5px] font-semibold text-ink-3">{/* the last step counts the Market for you: it is not a question, so it is never "Question 5 of 5" beside "4 of 4 answered" */}
              {step.id === "done" ? "Your results" : <>Question {Math.max(1, asks.findIndex((x) => x.id === steps[at]?.id) + 1)} of {asks.length}</>}{imp ? " · required" : ""}</span>
            {!imp && (closeHref
              ? <Link href={closeHref} aria-label="Close" className="wiz-x grid place-items-center size-10 -mt-2 -mr-2 rounded-full hover:bg-sunk text-ink-2 text-[20px] leading-none">×</Link>
              : <ActForm action={skipOnboardingAction} submit="Close and skip the rest" label={<span aria-hidden className="text-[20px] leading-none">×</span>} tone="quiet" className="-mt-2 -mr-2 [&>div]:mt-0 [&_button]:size-10 [&_button]:rounded-full [&_button]:p-0"><span /></ActForm>)}
          </div>
          <div key={step.id} className="grid gap-6">
            <header className="wiz-head grid gap-2">
              <h1 id="wiz-title" className="font-display font-[800] tracking-[-0.035em] leading-[1.02]" style={{ fontSize: "clamp(28px, 4vw, 44px)" }}>{step.title}</h1>
              <p className="text-[15px] text-ink-2 max-w-[60ch]">{step.why}</p>
              {READS[step.id].length > 0 && <p className="text-[12.5px] text-ink-3 max-w-[64ch]">This answer sets {READS[step.id].map((r) => r.what).join("; ")}.</p>}
            </header>
            <div className="ob-form grid gap-5">
              {step.id === "intent" && <IntentStep next={next} submit={submit} had={wants} />}
              {step.id === "who" && (actor.companyId ? <p className="text-[14px]">You act as <b>{actor.companyName}</b> already; add another company from Settings.</p> : <WhoStep />)}
              {step.id === "me" && <MeStep personId={actor.personId} companyId={actor.companyId} settings={actor.settings} />}
              {step.id === "company" && <CompanyStep />}
              {step.id === "find" && <FindStep q={sp.q} actor={actor} />}
              {step.id === "sectors" && <SectorsStep next={next} submit={submit} had={wants} fields={fields} industries={industries} company={company} />}
              {step.id === "prefs" && <PrefsStep next={next} submit={submit} had={wants} currency={actor.settings.currency} />}
              {step.id === "links" && <LinksStep next={next} submit={submit} had={links} linkedIn={!!loginProvider("linkedin")} said={sp.login} />}
              {step.id === "done" && <DoneStep had={wants} actor={actor} checkDetails={<CheckDetails personId={actor.personId} />} rooms={actor.companyId ? <SuggestedRooms actor={actor} fields={wants?.sectors ?? []} /> : null} />}
            </div>
            {/* Skip comes only once nothing important is left (Rohit 2026-10-24) */}
            {optional && step.id !== "done" && (
              <div className="flex flex-wrap items-center gap-4 border-t border-line pt-4 text-[13.5px]">
                {next && <Link href={`/start?step=${next}`} className="underline font-semibold text-ink-2">Skip this question</Link>}
                {!finished && <ActForm action={skipOnboardingAction} submit="Skip the rest for now" tone="line" className="[&>div]:mt-0"><span /></ActForm>}
              </div>
            )}
          </div>
        </section>
      </div>
    </WizardFrame>
  );
}
