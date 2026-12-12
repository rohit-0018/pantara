import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import Link from "next/link";
import { aiWorkById, changePrices, versionsOf, threadOfPlan } from "@/modules/studio/ai-queries";
import { SetUp } from "@/ui/UpLink";
import { aiWorkAllowed } from "@/modules/studio/ai-work";
import { AiWork } from "@/modules/studio/ui/AiWork";
import { officeOf } from "@/modules/studio/ai-download";

const UUID = /^[0-9a-f-]{36}$/;
const short = (t: string) => (t.length > 32 ? `${t.slice(0, 31).trimEnd()}…` : t); // the parent crumb stays one line at 375 px
export const metadata: Metadata = { title: "Studio · Pantara AI work" };

export default async function AiWorkPage({ params }: { params: Promise<{ id: string; workId: string }> }) {
  const { id, workId } = await params;
  if (!UUID.test(id) || !UUID.test(workId)) notFound();
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/studio/${id}/ai/${workId}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Studio" />;
  const [w, prices] = await Promise.all([aiWorkById(workId, actor.companyId), changePrices(actor.companyId)]);
  if (!w || w.plan_id !== id) notFound();
  if (w.href !== `/studio/${id}/ai/${workId}`) redirect(w.href); // the project is a finished piece's home (client 2026-12-04)
  const [versions, thread] = await Promise.all([versionsOf(w.root_id ?? w.id, actor.companyId), threadOfPlan(id, actor.companyId, actor.personId)]);
  // back to the conversation that holds the plan, with that plan on its canvas; a plan no conversation of this person's holds opens whole
  const back = thread ? `/studio?c=${thread.id}&plan=${id}` : `/studio/${id}`;
  const where = short(thread?.title?.trim() || w.objective);
  return (
    <div className="pt-2 grid gap-5">
      <div className="flex flex-wrap items-center justify-end gap-2 min-w-0">
        <SetUp label={where} href={back} />
        {/* every piece Pantara AI made for the company, one press away (call 2026-11-26, 18:27: "navigation towards all the Pantara done tasks") */}
        <Link href="/studio/made" className="ml-auto shrink-0 h-8 px-3.5 rounded-full bg-sunk text-[12.5px] font-semibold text-ink inline-flex items-center whitespace-nowrap transition-[background-color,scale] hover:bg-line active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">All made by Pantara AI</Link>
        <Link href={back} className="shrink-0 h-8 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink inline-flex items-center whitespace-nowrap transition-[border-color,scale] hover:border-ink/30 active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Open in the Studio</Link>
      </div>
      <AiWork can={aiWorkAllowed(actor)} objective={w.objective} prices={prices} share={w.share_id && actor.companyHandle ? `/p/${actor.companyHandle}/${w.share_id}` : null}
        versions={versions.map((v) => ({ id: v.id, version: v.version, state: v.state, credits: v.credits, note: v.note, ask: v.ask, href: v.href, at: new Date(v.created_at).toISOString() }))}
        work={{ learned: w.state === "done" ? w.learned ?? [] : [], id: w.id, planId: w.plan_id, seq: w.seq, kind: w.kind, title: w.title, body: w.body, svg: w.svg, html: w.html, meta: w.meta, state: w.state, credits: w.credits, error: w.error, version: w.version, ask: w.ask, file: officeOf(w.office)?.kind ?? null, picture: w.picture_id && w.state === "done" ? `/f/${w.picture_id}` : null }} />
    </div>
  );
}
