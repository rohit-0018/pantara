import { fmtDate } from "@/core/when";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { threads, quote } from "@/modules/assistant/queries";
import { Room, Display, Lead, Field, Textarea, Card } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { askAction } from "@/app/_actions/assistant";

export const metadata = { title: "Assistant" };

export default async function Assistant() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/assistant");
  if (!actor.companyId) redirect("/settings");
  const [list, q] = await Promise.all([threads(actor.companyId, actor.personId), quote(actor.companyId)]);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2 max-w-[860px]">
      <Room>
        <Display>Assistant</Display>
        <Lead className="mt-2">Answers from work that was actually completed here, with the rows they came from. When the record is too thin, it says so instead of guessing. To cut an objective into jobs, use <Link className="underline" href="/studio">the Studio</Link>.</Lead>
        <ActForm gate={canAct} action={askAction} submit={`Ask · ${q.credits} credit${q.credits === 1 ? "" : "s"}`} tone="brand" className="mt-5">
          <Field label="Your question" hint={`${q.balance} credits this month. A refusal costs nothing. Try: what have I delivered · what am I owed · why is my score what it is · what does Protocol Engineering pay · who could supply Front End · compare @a and @b`}><Textarea name="question" rows={2} required maxLength={2000} /></Field>
        </ActForm>
      </Room>
      {list.length > 0 && <Room><div className="grid gap-2">{list.map((t) => <Link key={t.id} href={`/assistant/${t.id}`} className="block"><Card tone="sunk" className="py-2 text-[13.5px]">{t.title} <span className="text-ink-3 text-[12px]">· {fmtDate(t.created_at, actor.settings)}</span></Card></Link>)}</div></Room>}
    </div>
  );
}
