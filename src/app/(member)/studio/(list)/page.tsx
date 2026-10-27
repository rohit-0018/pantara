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
import { VERBS, type Suggestion } from "@/modules/agent/suggest";
import { StudioChat } from "@/modules/agent/ui/StudioChat";
import { PlanCanvas } from "@/modules/agent/ui/PlanCanvas";

export const metadata = { title: "The Studio" };

export default async function Studio({ searchParams }: { searchParams: Promise<{ c?: string; plan?: string }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/studio");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Studio" />;
  const sp = await searchParams;
  const [threads, convo, q, trades, desk] = await Promise.all([
    studioThreads(actor), sp.c ? conversation(sp.c, actor) : Promise.resolve(null), quote(actor.companyId), startingTrades(actor.companyId), studioDesk(actor.companyId),
  ]);
  const planIds = (convo?.plan_ids ?? []) as string[];
  const planId = sp.plan && planIds.includes(sp.plan) ? sp.plan : planIds[planIds.length - 1];
  const [plan, hues] = planId ? await Promise.all([planById(planId, actor.companyId, actor), fieldHues()]) : [null, null];
  const tabs = planIds.length > 1 ? await Promise.all(planIds.map(async (id) => ({ id, label: (await planById(id, actor.companyId!))?.objective.slice(0, 40) ?? "a plan" }))) : [];
  const gate = allowed(actor, "company.act", null);
  // the trades a conversation can start from: the company's own first, then three of the platform's, and two questions
  const starters: Suggestion[] = [
    ...trades.slice(0, 4).map((t) => ({ kind: "start" as const, label: t.title, fill: t.title, template: t.label, hint: t.own ? "your trade" : undefined })),
    ...VERBS.filter((v) => !v.fill.endsWith(" ") && (!v.gate || allowed(actor, v.gate as never, null).ok)).slice(0, 2).map((v) => ({ kind: "do" as const, label: v.label, fill: v.fill })),
  ];
  const inConvo = new Set(planIds);
  return (
    <StudioChat key={convo?.id ?? "new"}
      threads={threads.map((t) => ({ id: t.id, title: t.title }))} threadId={convo?.id ?? null}
      turns={(convo?.turns ?? []).map((u) => ({ id: u.id, role: u.role, body: u.body, parts: u.parts, sources: u.sources }))}
      proposals={Object.fromEntries(Object.entries(convo?.proposals ?? {}).map(([k, v]) => [k, { state: v.state, says: v.says, href: v.href }]))}
      starters={starters} cost={{ turn: q.credits, cut: q.cut, balance: q.balance }} gate={gate.ok ? { ok: true } : { ok: false, why: gate.why }}
      canvas={plan && hues ? <PlanCanvas plan={plan} hues={hues} tabs={tabs} threadId={convo!.id} /> : null}
      plans={desk.cuts.filter((c) => !inConvo.has(c.id)).slice(0, 12).map((c) => ({ id: c.id, label: c.objective.slice(0, 60), state: c.state }))}
    />
  );
}
