import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { thread, quote, creditWords } from "@/modules/assistant/queries";
import { Turns } from "@/modules/assistant/ui/Thread";
import Link from "next/link";
import { guideFor } from "@/modules/assistant/guide";
import { PRoom, Label } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import "@/modules/assistant/ui/assistant.css";
import { askAction } from "@/app/_actions/assistant";

/** Named for the conversation's title (25 X-5). */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const actor = /^[0-9a-f-]{36}$/.test(id) ? await viewer() : null;
  const t = actor?.companyId ? await thread(id, actor.companyId, actor.personId) : null;
  return { title: t?.title ? `${t.title} · Assistant` : "Assistant" };
}

// One conversation: the thread as a chat, the box to follow up at its foot, the cost said once beside the button.
export default async function AssistantThread({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/assistant/${id}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The assistant" />;
  const [t, q] = await Promise.all([thread(id, actor.companyId, actor.personId), quote(actor.companyId)]);
  if (!t) notFound();
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const about = t.screen ? guideFor(t.screen) : null;
  return (
    <div className="grid gap-4 pt-2 max-w-[880px] mx-auto w-full">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div className="grid gap-1 min-w-0">
          <Label>Conversation{about && <> · about <Link className="underline" href={t.screen!.split("?")[0]!}>{about.name}</Link></>}</Label>
          <h1 className="font-display font-[800] text-[26px] md:text-[32px] leading-[1] tracking-[-0.035em] break-words">{t.title}</h1>
        </div>
        <Link href="/assistant" className="rounded-full bg-sunk px-3 py-1.5 text-[12.5px] font-semibold">All conversations</Link>
      </div>
      <PRoom className="thread-room grid gap-6">
        <Turns t={t} tz={actor.settings} />
        <ActForm gate={canAct} action={askAction} submit="Ask" tone="brand" busy="Reading the record" className="ask-pill on-paper border-t border-line pt-5" after={<span className="text-[12.5px] text-ink-3">{creditWords(q.credits)} about your record, {creditWords(q.draft)} to draft a job, {creditWords(q.cut)} for a cut, free about a screen · {q.balance} left this month</span>}>
          <input type="hidden" name="threadId" value={t.id} />
          <input name="question" aria-label="Follow up" required minLength={3} maxLength={2000} placeholder="Ask the next thing" autoComplete="off" className="ask-pill-input" />
        </ActForm>
      </PRoom>
    </div>
  );
}
