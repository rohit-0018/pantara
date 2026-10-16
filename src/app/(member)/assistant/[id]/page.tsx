import { notFound, redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { thread, quote } from "@/modules/assistant/queries";
import { Turns } from "@/modules/assistant/ui/Thread";
import Link from "next/link";
import { guideFor } from "@/modules/assistant/guide";
import { Room, Meta, Field, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { askAction } from "@/app/_actions/assistant";

export default async function AssistantThread({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/assistant/${id}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The assistant" />;
  const [t, q] = await Promise.all([thread(id, actor.companyId, actor.personId), quote(actor.companyId)]);
  if (!t) notFound();
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-4 pt-2 max-w-[860px]">
      <Room><Meta>{t.title}{t.screen && guideFor(t.screen) && <> · about <Link className="underline" href={t.screen.split("?")[0]!}>{guideFor(t.screen)!.name}</Link></>}</Meta><div className="mt-3"><Turns t={t} tz={actor.settings} /></div>
        <ActForm gate={canAct} action={askAction} submit={`Ask · ${q.credits} credit${q.credits === 1 ? "" : "s"}, free about a screen`} tone="brand" className="mt-4"><input type="hidden" name="threadId" value={t.id} /><Field label="Follow up"><Textarea name="question" rows={2} required maxLength={2000} /></Field></ActForm>
      </Room>
    </div>
  );
}
