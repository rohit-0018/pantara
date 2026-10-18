// The assistant, on the prototype's Analyst layout (legacy/src/app/analyst, .data/proto/_analyst.png): a dark room that says
// what to do, one box, suggestions; beside it what it can and will not do; below, the conversations. A question about a screen
// is free and open to anybody signed in (assistant.help); a question about a record needs a company (assistant.ask).
import Link from "next/link";
import { redirect } from "next/navigation";
import { fmtDate } from "@/core/when";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { threads, quote, creditWords } from "@/modules/assistant/queries";
import { guideFor } from "@/modules/assistant/guide";
import { Field, Textarea, Pill } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { PRoom, Label, H, Fig } from "@/ui/proto";
import { Suggest } from "@/modules/assistant/ui/Suggest";
import { askAction, helpAction } from "@/app/_actions/assistant";
import { readParams } from "@/core/params";

export const metadata = { title: "Assistant" };

const CAN = [
  ["Read your record", "What you delivered, what you are owed, why your score is what it is, each figure with the rows behind it."],
  ["Read the market", "What a field pays, how fast it settles, who has delivered in it, from settled work only."],
  ["Explain a screen", "What a page is for, what you can do there and what its words mean. Free, and open to anybody signed in."],
  ["Draft a job", "Say “draft a job: …” with what you need; it writes the title, field, scope and what done means, and opens it on the posting form for you to edit."],
  ["Cut an objective", "Start with “cut:” and it goes to the Studio: priced jobs, the Studio's credits."],
] as const;
const WONT = [
  ["Estimate from too few rows", "Under three settled jobs it says the record is too thin, instead of printing a guess."],
  ["Act without you", "It drafts and cuts; nothing is posted, accepted or paid until you do it."],
  ["Show what you may not see", "It reads through the same visibility rules as every page."],
] as const;

export default async function Assistant({ searchParams }: { searchParams: Promise<{ about?: string }> }) {
  const { about } = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=${encodeURIComponent(about ? `/assistant?about=${about}` : "/assistant")}`);
  const guide = about ? guideFor(about) : null;
  const inCompany = !!actor.companyId;
  const [list, q] = inCompany ? await Promise.all([threads(actor.companyId!, actor.personId), quote(actor.companyId!)]) : [[], null];
  const canAct = allowed(actor, "company.act", null); // a viewer reads: the record box gives way to the reason
  const suggestions = guide
    ? ["What can I do here?", "What do the words on this page mean?", "Where do I start on this page?"]
    : inCompany
      ? ["What have I delivered?", "What am I owed?", "Why is my score what it is?", "What is waiting on me?", "How do I post a job?"]
      : ["How do I post a job?", "What is the market?", "How does money get held?", "What does the operator overview show?"];
  const box = (
    <Field label="Your question" hint={guide ? (q ? `Questions about this screen are free; questions about your record cost ${q.credits} credit${q.credits === 1 ? "" : "s"} (${q.balance} left this month).` : "Questions about this screen are free. Questions about a record need a company to act as.") : q ? `${q.balance} credits this month. A question about a screen is free; one about your record costs ${creditWords(q.credits)}, drafting a job ${creditWords(q.draft)}, a cut (cut: …) ${creditWords(q.cut)}.` : "A question about a screen or a task is free. Questions about a record need a company to act as."}>
      <Textarea id="ask" name="question" required minLength={3} maxLength={2000} rows={3} placeholder="Say what you want, or ask it anything" className="bg-surface text-ink text-[15px]" />
    </Field>
  );
  return (
    <div className="grid gap-5 pt-2">
      <PRoom tone="dark" lit>
        <div className="grid gap-8 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="grid gap-5 content-start">
            <Label>Pantara assistant</Label>
            <h1 className="font-display font-[800] leading-[0.92] tracking-[-0.04em] text-[38px] md:text-[56px]">Say what you want in a sentence.</h1>
            <p className="text-[15px] text-oink-2 max-w-[52ch]">Ask for anything. It answers from work that was actually finished here, names the rows it read, and says so when the record is too thin.</p>
            <div className="[&_label>span:first-child]:text-oink-2 [&_label>span:last-child]:text-oink-2 [&_.field-hint]:text-oink-2">
              {q
                ? <ActForm gate={canAct} action={askAction} submit="Ask" tone="brand" busy="Reading the record">{guide && <input type="hidden" name="screen" value={about!} />}{box}</ActForm>
                : <ActForm action={helpAction} submit="Ask" tone="brand" busy="Looking it up">{guide && <input type="hidden" name="screen" value={about!} />}{box}</ActForm>}
            </div>
            <Suggest items={suggestions} dark />
          </div>
          <div className="grid gap-4 content-start md:border-l md:border-oline md:pl-8">
            <Label>What it can do</Label>
            {CAN.map(([t, d]) => <div key={t} className="grid gap-0.5"><span className="font-semibold text-[14px] text-oink">{t}</span><span className="text-[13px] text-oink-2">{d}</span></div>)}
            {q && <div className="grid grid-cols-2 gap-4 pt-3 border-t border-oline"><Fig value={q.balance} label="credits left this month" size={28} /><Fig value={list.length} label="conversations kept" size={28} /></div>}
          </div>
        </div>
      </PRoom>

      {guide && (
        <PRoom tone="soft">
          <Label>About this screen</Label>
          <h2 className="font-display font-[800] text-[26px] tracking-[-0.03em] mt-1">{guide.name}</h2>
          <p className="mt-2 text-[14px] max-w-[70ch]">{guide.what}</p>
          <div className="grid md:grid-cols-2 gap-5 mt-4">
            <div><Label>You can</Label><ul className="mt-2 grid gap-1 text-[13.5px] list-disc pl-5">{guide.can.map((c) => <li key={c}>{c}</li>)}</ul></div>
            {guide.states && <div><Label>The words</Label><dl className="mt-2 grid gap-1 text-[13px]">{Object.entries(guide.states).map(([k, v]) => <div key={k} className="flex gap-2 items-baseline"><dt><Pill>{k}</Pill></dt><dd className="text-ink-2">{v}</dd></div>)}</dl></div>}
          </div>
          <div className="mt-4 flex gap-3 flex-wrap text-[13px]"><Link className="underline font-semibold" href={about!.split("?")[0]!}>Back to {guide.name}</Link>{guide.next?.filter((n) => !n.includes(":")).map((n) => { const g = guideFor(n); return g ? <Link key={n} className="underline" href={n}>{g.name}</Link> : null; })}</div>
        </PRoom>
      )}
      {about && !guide && <PRoom tone="sunk"><p className="text-[14px]">No screen answers to that address. Open the page you mean and use &ldquo;Ask about this page&rdquo;.</p></PRoom>}

      <div className="grid gap-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-start">
        <PRoom>
          <H sub={inCompany ? "Each one keeps its answers and the rows they came from." : "Questions about a screen are answered on the spot and not kept."}>Your conversations</H>
          {list.length > 0
            ? <div className="grid gap-2 mt-4">{list.map((t) => <Link key={t.id} href={`/assistant/${t.id}`} className="rounded-[20px] bg-sunk px-4 py-3 hover:bg-line grid gap-0.5"><span className="font-semibold text-[14px]">{t.title}</span><span className="text-[12px] text-ink-3">{fmtDate(t.created_at, actor.settings)}</span></Link>)}</div>
            : <div className="mt-4 rounded-[20px] bg-sunk px-5 py-6 grid gap-3 justify-items-start">{/* a door, not one line in a tall white card (26 V-46) */}
                <p className="text-[13.5px] text-ink-2">{inCompany ? "None yet. Your first question starts the first conversation, and it stays here with the rows each answer came from." : "Nothing is kept for an account with no company."}</p>
                {inCompany && <a href="#ask" className="inline-flex items-center min-h-10 px-5 rounded-full bg-ink text-paper text-[13.5px] font-semibold">Ask your first question</a>}
              </div>}
        </PRoom>
        <div className="grid gap-5 content-start">
          <PRoom tone="sunk">
            <Label>What it will not do</Label>
            <div className="grid gap-3 mt-3">{WONT.map(([t, d]) => <div key={t} className="grid gap-0.5"><span className="font-semibold text-[14px]">{t}</span><span className="text-[13px] text-ink-2">{d}</span></div>)}</div>
          </PRoom>
          <PRoom tone="soft">
            <Label>To cut a whole objective</Label>
            <p className="text-[13.5px] mt-2">The Studio turns a sentence into priced jobs with a scope and what done means. <Link className="underline font-semibold" href="/studio">Open the Studio</Link></p>
          </PRoom>
        </div>
      </div>
    </div>
  );
}
