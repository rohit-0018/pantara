// Stage 5 · What we have for you (Kirill 2026-10-21): the count is marketCount over the same filters the Market link opens, so they agree.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { fmt, toDecimalString } from "@/core/money";
import type { Actor } from "@/core/session";
import { marketCount } from "@/modules/jobs/market-queries";
import { finishOnboardingAction } from "@/app/_actions/onboarding-wants";

type Had = { intents: string[]; sectors: string[]; fund_stages: string[]; fund_industries: string[]; min_job_minor: bigint | null; min_job_currency: string | null } | null;
const CAPITAL = "CP";

/** The Market's own address for a set of filters: ?field=A,B for several sectors, min and cur for the smallest job. */
export function marketHref(f: { fields?: string[]; priceMin?: bigint; currency?: string }) {
  const q = new URLSearchParams();
  if (f.fields?.length) q.set("field", f.fields.join(","));
  if (f.priceMin !== undefined) { q.set("min", toDecimalString(f.priceMin)); q.set("cur", f.currency ?? "GBP"); }
  return `/market${q.size ? `?${q}` : ""}`;
}

export async function workMatch(had: Had, actor: Actor) {
  const fields = had?.sectors.length ? had.sectors : undefined;
  const priceMin = had?.min_job_minor || undefined;
  const currency = priceMin ? had?.min_job_currency ?? actor.settings.currency : undefined;
  const params = { fields, priceMin, currency };
  return { n: await marketCount(params, actor), sectors: fields?.length ?? 0, priceMin, currency, href: marketHref(params) };
}

export async function fundMatch(actor: Actor) {
  const params = { fields: [CAPITAL] };
  return { n: await marketCount(params, actor), href: marketHref(params) };
}

export async function DoneStep({ had, actor, checkDetails, rooms }: { had: Had; actor: Actor; checkDetails?: React.ReactNode; /** societies to join, drawn by the societies module (Milestones p1 §5) */ rooms?: React.ReactNode }) {
  const ticked = new Set(had?.intents ?? []);
  const funds = ticked.has("fund");
  const works = ticked.has("do") || (!funds && !ticked.has("need"));
  const [work, fund] = await Promise.all([works ? workMatch(had, actor) : null, funds ? fundMatch(actor) : null]);
  const jobs = (n: number) => `${n} ${n === 1 ? "job" : "jobs"}`;
  return (
    <div className="grid gap-5">
      {work && (
        <section className="grid gap-3 rounded-[22px] border border-line p-5">
          <p className="text-[22px] font-bold tracking-[-0.01em]">
            We have {jobs(work.n)} {work.sectors ? `in ${work.sectors} ${work.sectors === 1 ? "sector" : "sectors"}` : "across every sector"}
            {work.priceMin ? ` which pay at least ${fmt(work.priceMin, work.currency!).replace(/\.00$/, "")}` : ""} that can be taken now.
          </p>
          {work.n === 0 && <p className="text-[13.5px] text-ink-2">Nothing fits yet. New work is posted every day; widen your sectors in Settings, or look at everything open.</p>}
          <Link href={work.n ? work.href : "/market"} className="w-fit inline-flex items-center h-11 px-5 rounded-full bg-brand text-[#1b1420] font-semibold">{work.n ? "Take me to them" : "See every open job"}</Link>
        </section>
      )}
      {fund && (
        <section className="grid gap-3 rounded-[22px] border border-line p-5">
          <p className="text-[22px] font-bold tracking-[-0.01em]">
            {had?.fund_industries.length || had?.fund_stages.length ? <>We have {fund.n} funding {fund.n === 1 ? "opportunity" : "opportunities"} in {had?.fund_industries.length || "every"} {had?.fund_industries.length && had.fund_industries.length > 1 ? "sectors" : "sector"} at {had?.fund_stages.length || "every"} {had?.fund_stages.length && had.fund_stages.length > 1 ? "stages" : "stage"}.</> : <>We have {fund.n} funding {fund.n === 1 ? "opportunity" : "opportunities"} open now.</>}
          </p>
          <p className="text-[13.5px] text-ink-2">You can look at every one now. Taking one up needs the investor check first.</p>
          <Link href={fund.href} className="w-fit inline-flex items-center h-11 px-5 rounded-full bg-brand text-[#1b1420] font-semibold">{fund.n ? "Take me to them" : "See the Market"}</Link>
        </section>
      )}
      {!work && !fund && (
        <section className="grid gap-3 rounded-[22px] border border-line p-5">
          <p className="text-[22px] font-bold tracking-[-0.01em]">Post what you need, and the people who do that work see it on the Market.</p>
          <Link href="/jobs/new" className="w-fit inline-flex items-center h-11 px-5 rounded-full bg-brand text-[#1b1420] font-semibold">Post a job</Link>
        </section>
      )}
      {rooms}
      {checkDetails}
      <ActForm action={finishOnboardingAction} submit="Get started" tone="line"><span /></ActForm>
    </div>
  );
}
