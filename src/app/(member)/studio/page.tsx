import { fmtDateTime } from "@/core/when";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { plansOf, creditsOf } from "@/modules/studio/queries";
import { Room, Display, Lead, Card, Meta, Pill, Field, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { decomposeAction, deletePlanAction } from "@/app/_actions/studio";
import { stateWord } from "@/ui/labels";

export const metadata = { title: "The Studio" };

export default async function Studio() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/studio");
  if (!actor.companyId) redirect("/settings");
  const [plans, credits] = await Promise.all([plansOf(actor.companyId), creditsOf(actor.companyId)]);
  const can = allowed(actor, "job.post", null);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <Display>The Studio</Display>
        <Lead className="mt-2">Say what you need in plain words. It is cut into jobs from trades that have been written up, priced from what that work has settled at here, and it refuses when it cannot do that honestly.</Lead>
        {can.ok ? (
          <ActForm gate={canAct} action={decomposeAction} submit={`Cut it into jobs · ${credits.decompose} credit${credits.decompose === 1 ? "" : "s"}`} tone="brand" className="mt-5 max-w-[720px]">
            <Field label="What do you need?" hint={`${credits.balance} credits this month. A cut that refuses costs nothing.`}><Textarea name="objective" rows={4} maxLength={4000} required placeholder="Take our settlement layer to mainnet with an audit and a position dashboard." /></Field>
          </ActForm>
        ) : <p className="mt-4 text-[14px] text-disputed-deep">{can.why}</p>}
      </Room>
      {plans.length > 0 && (
        <Room>
          <Meta>Your cuts</Meta>
          <div className="grid gap-2 mt-3">{plans.map((p) => (
            <Card key={p.id} tone="sunk" className="py-3 text-[13.5px] flex items-start justify-between gap-3 flex-wrap">
              <div className="min-w-0"><Link className="font-semibold hover:underline" href={p.state === "refused" ? "#" : `/studio/${p.id}`}>{p.objective.slice(0, 120)}</Link> <Pill className="ml-1">{stateWord("studio", p.state)}</Pill><div className="text-[12.5px] text-ink-3 mt-0.5">{p.state === "refused" ? p.refusal_reason : <>{(p.rows as unknown[]).length} jobs · {(p.from_label ?? "").replace(/ · (\d+) of (\d+) terms/, " · $1 of its $2 lines matched")} · {fmtDateTime(p.updated_at, actor.settings)}</>}</div></div>
              {p.state !== "posted" && <ActForm gate={canAct} action={deletePlanAction} submit="Discard" tone="line" follow={false}><input type="hidden" name="planId" value={p.id} /></ActForm>}
            </Card>
          ))}</div>
        </Room>
      )}
    </div>
  );
}
