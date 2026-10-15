import { fmtDate } from "@/core/when";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { threads, quote } from "@/modules/assistant/queries";
import { guideFor } from "@/modules/assistant/guide";
import { Room, Display, Lead, Meta, Field, Textarea, Card, Pill } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { askAction } from "@/app/_actions/assistant";

export const metadata = { title: "Assistant" };

export default async function Assistant({ searchParams }: { searchParams: Promise<{ about?: string }> }) {
  const { about } = await searchParams;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=${encodeURIComponent(about ? `/assistant?about=${about}` : "/assistant")}`);
  const guide = about ? guideFor(about) : null;
  if (!actor.companyId && !guide) redirect("/settings");
  const [list, q] = actor.companyId ? await Promise.all([threads(actor.companyId, actor.personId), quote(actor.companyId)]) : [[], null];
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2 max-w-[860px]">
      {guide && (
        <Room tone="sunk">
          <Meta>About this screen</Meta>
          <h2 className="font-display text-[22px] mt-1">{guide.name}</h2>
          <p className="mt-2 text-[14px]">{guide.what}</p>
          <ul className="mt-3 grid gap-1 text-[13.5px] list-disc pl-5">{guide.can.map((c) => <li key={c}>{c}</li>)}</ul>
          {guide.states && <dl className="mt-3 grid gap-1 text-[13px]">{Object.entries(guide.states).map(([k, v]) => <div key={k} className="flex gap-2"><dt><Pill>{k}</Pill></dt><dd className="text-ink-2">{v}</dd></div>)}</dl>}
          <div className="mt-3 flex gap-2 flex-wrap text-[12.5px]"><Link className="underline" href={about!.split("?")[0]!}>Back to {guide.name}</Link>{guide.next?.map((n) => { const g = guideFor(n.replace(/:[a-z]+/g, "x")); return g && !n.includes(":") ? <Link key={n} className="underline" href={n}>{g.name}</Link> : null; })}</div>
        </Room>
      )}
      {about && !guide && <Room tone="sunk"><p className="text-[14px]">No screen answers to that address. Open the page you mean and use &ldquo;Ask about this page&rdquo;.</p></Room>}
      <Room>
        <Display>Assistant</Display>
        <Lead className="mt-2">Answers from work that was actually completed here, with where they came from. When the record is too thin, it says so instead of guessing. A question about a screen is free. To cut an objective into jobs, use <Link className="underline" href="/studio">the Studio</Link>.</Lead>
        {q ? (
          <ActForm gate={canAct} action={askAction} submit={`Ask · ${q.credits} credit${q.credits === 1 ? "" : "s"}, free about a screen`} tone="brand" className="mt-5">
            {guide && <input type="hidden" name="screen" value={about!} />}
            <Field label="Your question" hint={guide ? `About ${guide.name}, free: what can I do here · how does this work. About your record, ${q.credits} credit: what am I owed · why is my score what it is. ${q.balance} credits this month.` : `${q.balance} credits this month. A refusal costs nothing. Try: what have I delivered · what am I owed · why is my score what it is · what is waiting on me · what does Protocol Engineering pay · who could supply Front End · compare @a and @b · how do I post a job · J-XXXXXX status · cut: an objective in a sentence (the Studio's credits)`}><Textarea name="question" rows={2} required maxLength={2000} placeholder={guide ? "What can I do here?" : undefined} /></Field>
          </ActForm>
        ) : <p className="mt-4 text-[13.5px] text-ink-2">Questions about your record need a company; this account has none.</p>}
      </Room>
      {list.length > 0 && <Room><div className="grid gap-2">{list.map((t) => <Link key={t.id} href={`/assistant/${t.id}`} className="block"><Card tone="sunk" className="py-2 text-[13.5px]">{t.title} <span className="text-ink-3 text-[12px]">· {fmtDate(t.created_at, actor.settings)}</span></Card></Link>)}</div></Room>}
    </div>
  );
}
