// The Studio (design/29): a conversation that builds. Conversations on the left, the thread in the middle, the conversation's plan on the
// canvas. ?c= opens a conversation, &plan= picks one of its plans for the canvas; the board at /studio/[id] is the plan whole.
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { studioDesk, fieldHues } from "@/modules/studio/studio-queries";
import { planById, startingTrades } from "@/modules/studio/queries";
import { quote } from "@/modules/assistant/queries";
import { studioThreads, conversation } from "@/modules/agent/queries";
import { openings } from "@/modules/agent/next";
import { workFigures, jobTypes } from "@/modules/jobs/queries";
import { fmtDate } from "@/core/when";
import { StudioChat } from "@/modules/agent/ui/StudioChat";
import { PlanCanvas } from "@/modules/agent/ui/PlanCanvas";

export const metadata = { title: "The Studio" };

export default async function Studio({ searchParams }: { searchParams: Promise<{ c?: string; plan?: string }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/studio");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Studio" />;
  const sp = await searchParams;
  const [threads, convo, q, trades, desk, work] = await Promise.all([
    studioThreads(actor), sp.c ? conversation(sp.c, actor) : Promise.resolve(null), quote(actor.companyId), startingTrades(actor.companyId), studioDesk(actor.companyId), workFigures(actor.companyId, 0, 0),
  ]);
  const planIds = (convo?.plan_ids ?? []) as string[];
  const planId = sp.plan && planIds.includes(sp.plan) ? sp.plan : planIds[planIds.length - 1];
  const [plan, hues, types] = planId ? await Promise.all([planById(planId, actor.companyId, actor), fieldHues(), jobTypes()]) : [null, null, []];
  const tabs = planIds.length > 1 ? await Promise.all(planIds.map(async (id) => ({ id, label: (await planById(id, actor.companyId!))?.objective.slice(0, 40) ?? "a plan" }))) : [];
  const gate = allowed(actor, "company.act", null);
  // the first suggestions come from where the company stands: its newest plan not posted, what waits on it, then its own trades first
  const draft = desk.cuts.find((c) => c.state === "draft") ?? null;
  const draftThread = draft ? (await studioThreads(actor, draft.id))[0]?.id ?? null : null;
  const starters = openings({ draft: draft ? { id: draft.id, objective: draft.objective, threadId: draftThread } : null, waiting: work.toMove, trades: trades.slice(0, 4).map((t) => ({ label: t.label, title: t.title, own: t.own })) });
  const stateOf = new Map(desk.cuts.map((c) => [c.id, c.state]));
  const inConvo = new Set(planIds);
  const unpriced = plan && plan.state !== "posted" ? plan.rows.filter((r) => !r.price && !r.postedJobId).length : 0;
  return (
    <StudioChat key={convo?.id ?? "new"}
      threads={threads.map((t) => { const last = ((t.plan_ids ?? []) as string[]).at(-1); return { id: t.id, title: t.title, when: fmtDate(t.created_at, actor.settings), state: ["draft", "posted"].find((x) => last && stateOf.get(last) === x) ?? null }; })} threadId={convo?.id ?? null}
      turns={(convo?.turns ?? []).map((u) => ({ id: u.id, role: u.role, body: u.body, parts: u.parts, sources: u.sources }))}
      proposals={Object.fromEntries(Object.entries(convo?.proposals ?? {}).map(([k, v]) => [k, { state: v.state, says: v.says, href: v.href }]))}
      starters={starters} cost={{ turn: q.credits, cut: q.cut, balance: q.balance }} gate={gate.ok ? { ok: true } : { ok: false, why: gate.why }}
      canvas={plan && hues ? <PlanCanvas key={plan.id} plan={plan} hues={hues} types={Object.fromEntries(types.map((t) => [t.code, t.name]))} tabs={tabs} threadId={convo!.id} gate={gate.ok ? { ok: true } : { ok: false, why: gate.why }} /> : null}
      planSays={plan ? `${plan.rows.length} jobs${unpriced ? ` · ${unpriced} unpriced` : ""}` : undefined}
      plans={desk.cuts.filter((c) => !inConvo.has(c.id)).slice(0, 12).map((c) => ({ id: c.id, label: c.objective.slice(0, 60), state: c.state }))}
    />
  );
}
