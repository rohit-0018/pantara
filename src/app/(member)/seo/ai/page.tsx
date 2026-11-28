// AI answers (/seo/ai, GEO spec 2026-09-17, first slice): what AI engines say when asked what the company's customers ask.
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { premiumOf } from "@/modules/premium/queries";
import { aiSetupOf, aiRunOf } from "@/modules/seo/ai-queries";
import { AiSetup, AiRuns, AiRun } from "@/modules/seo/ui/AiAnswers";
import { SetUp } from "@/ui/UpLink";

export const metadata = { title: "AI answers" };

export default async function AiAnswersPage({ searchParams }: { searchParams: Promise<{ run?: string }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo/ai");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Business analytics" />;
  const { run } = await searchParams;
  const [s, me] = await Promise.all([aiSetupOf(actor.companyId), premiumOf(actor.companyId)]);
  const at = run && /^[0-9a-f-]{36}$/i.test(run) ? run : s.runs[0]?.id ?? null;
  const v = at ? await aiRunOf(at, actor.companyId) : null;
  const gate = allowed(actor, "company.edit", null); // a plain value: a function cannot cross to the client form
  return (
    <div className="grid gap-6 pt-2">
      <SetUp label="Business analytics" href="/seo" />
      <header className="grid gap-2 pb-4 border-b border-line">
        <h1 className="font-display font-[800] tracking-[-0.04em] leading-[0.92] text-[32px] md:text-[44px]">AI answers</h1>
        <p className="text-[15px] text-ink-2 max-w-[60ch]">Ask AI engines what your customers ask, and see where your business is named and which sites they cite.</p>
      </header>
      <AiSetup brands={s.brands} prompts={s.prompts} surfaces={s.surfaces} each={s.each} weekly={s.weekly} gate={gate} included={!!me.plan.features.seo_scan} planName={me.plan.name} />
      <AiRuns runs={s.runs} at={v?.run.id ?? null} />
      {v ? <AiRun v={v} /> : <p className="text-[14px] text-ink-2">No run yet. Name your business, add a few prompts, then ask the engines.</p>}
    </div>
  );
}
