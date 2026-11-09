// The assistant, on the prototype's Analyst layout (legacy/src/app/analyst, AskBox): a dark room that says what to do, one line
// with Ask inside it, suggestions and the pool; beside it what it can do, or once something is asked, the working of the last answer;
// below, the conversations, the pool by kind and what it will not do. A question about a screen
// is free and open to anybody signed in (assistant.help); a question about a record needs a company (assistant.ask).
import Link from "next/link";
import { redirect } from "next/navigation";
import { fmtDate } from "@/core/when";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { threads, quote, creditWords, lastWorking } from "@/modules/assistant/queries";
import { creditUse } from "@/modules/premium/queries";
import { Pool } from "@/modules/premium/ui/Pool";
import { Working } from "@/modules/assistant/ui/Working";
import { guideFor } from "@/modules/assistant/guide";
import { Pill } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { PRoom, Label, H } from "@/ui/proto";
import { Suggest } from "@/modules/assistant/ui/Suggest";
import { askAction, helpAction } from "@/app/_actions/assistant";
import "@/modules/assistant/ui/assistant.css";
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
  const [list, q, w, pool] = inCompany ? await Promise.all([threads(actor.companyId!, actor.personId), quote(actor.companyId!), lastWorking(actor.companyId!, actor.personId), creditUse(actor.companyId!)]) : [[], null, null, null];
  const canAct = allowed(actor, "company.act", null); // a viewer reads: the record box gives way to the reason
  const suggestions = guide
    ? ["What can I do here?", "What do the words on this page mean?", "Where do I start on this page?"]
    : inCompany
      ? ["What have I delivered?", "What am I owed?", "Why is my score what it is?", "What is waiting on me?", "How do I post a job?"]
      : ["How do I post a job?", "What is the market?", "How does money get held?", "What does the operator overview show?"];
  // one line, the box with Ask inside it (legacy AskBox); the cost said once under it, short
  const box = <input id="ask" name="question" required minLength={3} maxLength={2000} aria-label="Your question" placeholder="Say what you want, or ask it anything" autoComplete="off" className="ask-pill-input" />;
  const cost = guide
    ? (q ? `Questions about this screen are free; about your record, ${creditWords(q.credits)}.` : "Questions about this screen are free. Questions about a record need a company to act as.")
    : q ? `About a screen, free · about your record, ${creditWords(q.credits)} · drafting a job, ${creditWords(q.draft)} · a cut, ${creditWords(q.cut)}.` : "A question about a screen or a task is free. Questions about a record need a company to act as.";
  const can = (dark: boolean) => CAN.map(([t, d]) => <div key={t} className="can-item grid gap-0.5"><span className={`font-semibold text-[14px] ${dark ? "text-oink" : ""}`}>{t}</span><span className={`text-[13px] ${dark ? "text-oink-2" : "text-ink-2"}`}>{d}</span></div>);
  return (
    <div className="grid gap-5 pt-2">
      <PRoom tone="dark" lit>
        <div className="grid gap-8 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="grid gap-5 content-start">
            <Label>Pantara assistant</Label>
            <h1 className="font-display font-[800] leading-[0.92] tracking-[-0.04em] text-[38px] md:text-[56px]">Say what you want in a sentence.</h1>
            <p className="text-[15px] text-oink-2 max-w-[52ch]">Ask for anything. It answers from work that was actually finished here, names the rows it read, and says so when the record is too thin.</p>
            {q
              ? <ActForm gate={canAct} action={askAction} submit="Ask" tone="brand" busy="Reading the record" className="ask-pill">{guide && <input type="hidden" name="screen" value={about!} />}{box}</ActForm>
              : <ActForm action={helpAction} submit="Ask" tone="brand" busy="Looking it up" className="ask-pill">{guide && <input type="hidden" name="screen" value={about!} />}{box}</ActForm>}
            <Suggest items={suggestions} dark />
            <div className="grid gap-2">
              {q && pool && (
                <span className="flex items-center gap-3 flex-wrap">
                  <span className="inline-flex items-baseline gap-2"><b className="text-[17.5px] tabular-nums text-oink whitespace-nowrap shrink-0">{q.balance.toLocaleString("en-GB")}</b><span className="text-[12px] text-oink-2">credits left, one pool with the Studio and SEO</span></span>
                  <span aria-hidden className="w-[118px] h-[3px] rounded-full bg-[#ffffff24] overflow-hidden"><span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (pool.used / Math.max(1, pool.used + pool.left)) * 100)}%` }} /></span>
                </span>
              )}
              <span className="text-[12px] text-oink-2 max-w-[60ch]">{cost}</span>
            </div>
          </div>
          <div className="grid gap-4 content-start md:border-l md:border-oline md:pl-8">
            {w ? <Working w={w} /> : <><Label>What it can do</Label>{can(true)}</>}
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
        <div className="grid gap-5 content-start min-w-0">
        <PRoom>
          <H sub={inCompany ? "Each one keeps its answers and the rows they came from." : "Questions about a screen are answered on the spot and not kept."}>Your conversations</H>
          {list.length > 0
            ? <div className="grid gap-2 mt-4">{list.map((t) => <Link key={t.id} href={`/assistant/${t.id}`} className="conv-row rounded-[20px] bg-sunk pl-5 pr-4 py-3 hover:bg-sunk grid gap-0.5"><span className="font-semibold text-[14px]">{t.title}</span><span className="text-[12px] text-ink-3">{fmtDate(t.created_at, actor.settings)}</span></Link>)}</div>
            : <div className="mt-4 rounded-[20px] bg-sunk px-5 py-6 grid gap-3 justify-items-start">{/* a door, not one line in a tall white card (26 V-46) */}
                <p className="text-[13.5px] text-ink-2">{inCompany ? "None yet. Your first question starts the first conversation, and it stays here with the rows each answer came from." : "Nothing is kept for an account with no company."}</p>
                {inCompany && <a href="#ask" className="inline-flex items-center min-h-10 px-5 rounded-full bg-ink text-paper text-[13.5px] font-semibold">Ask your first question</a>}
              </div>}
        </PRoom>
        {w && <PRoom><Label>What it can do</Label><div className="grid sm:grid-cols-2 gap-4 mt-3">{can(false)}</div></PRoom>}{/* the working took its place in the dark room */}
        </div>
        <div className="grid gap-5 content-start">
          {pool && <Pool u={pool} />}
          <PRoom tone="sunk">
            <Label>What it will not do</Label>
            <div className="grid gap-3 mt-3">{WONT.map(([t, d]) => <div key={t} className="can-item wont grid gap-0.5"><span className="font-semibold text-[14px]">{t}</span><span className="text-[13px] text-ink-2">{d}</span></div>)}</div>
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
