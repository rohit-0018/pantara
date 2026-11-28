"use client";
// The scenes of the Studio preview (page.tsx): each a member's message and the Studio's answer, drawn by the real parts in the markup
// StudioChat uses, with sample rows for a candle business. Nothing here posts: a press may reach the server and be refused.
import { Turn, AskChips, Waiting, Versions, CHIP, type ChatTurn } from "@/modules/agent/ui/TurnParts";
import type { CardState } from "@/modules/agent/ui/ProposalCard";
import type { Part, PlanCard, BoardData, JobCard } from "@/core/agent/turns";
import { Mark } from "@/ui/Mark";

const AT = "2026-11-28T10:00:00.000Z";
const SOON = "2026-12-12T17:00:00.000Z";
const hue = (k: string) => ({ solid: `var(--color-d-${k})`, room: `var(--color-d-${k}-room)`, deep: `var(--color-d-${k}-deep)` });
const brick = (seq: number, title: string, fieldId: string, fieldName: string, k: string, price: string | null, x: Partial<PlanCard> = {}): PlanCard => ({
  planId: "demo-plan", seq, title, price, currency: "GBP", fieldId, fieldName, hue: hue(k), typeName: null, typeCode: null, scope: null,
  criteria: ["Delivered as files you own", "Two rounds of changes"], phase: seq <= 2 ? "Brand" : seq <= 4 ? "Shop" : "Launch", postedJobId: null,
  after: seq > 1 ? [{ seq: seq - 1, title: "the one before" }] : [], unlocks: [], weeks: 2, weeksFrom: "default", ...x,
});
const BRICKS: PlanCard[] = [
  brick(1, "Brand name and logo", "DS", "Design", "ds", "60000"),
  brick(2, "Candle recipes, tested", "RS", "Research & Data", "rs", "45000"),
  brick(3, "Product photos", "DS", "Design", "ds", "35000", { ai: { can: true, mode: "full", what: "Studio shots of each candle", by: "ai", aiHours: 1, marketWeeks: 2, work: null } as PlanCard["ai"] }),
  brick(4, "Online shop", "FE", "Front End", "fe", "120000"),
  brick(5, "Launch ads", "GR", "Growth", "gr", null),
];
const BOARD: BoardData = {
  planId: "demo-plan", objective: "Start a candle business", state: "draft", at: AT, total: 5, posted: 0, ready: 4, cost: "£2,600", weeks: 6, roughWeeks: true,
  unpriced: [5], phases: [{ phase: "Brand", n: 2 }, { phase: "Shop", n: 2 }, { phase: "Launch", n: 1 }], bricks: BRICKS,
};
const JOB: JobCard = {
  id: "demo-job", code: "J-DEMO", title: "Logo for a candle brand", href: "/market", state: "open", stateWord: "Open", side: "posted", field: "Design",
  price: "60000", currency: "GBP", deadline: SOON, posted: AT, project: null, other: null, about: "A wordmark and a small mark for labels and the shop.", checks: 3, held: null, next: "Waiting for an offer",
};
const SRC = [{ url: "https://www.example.com/candle-market", title: "The candle market in 2026" }, { url: "https://www.example.org/pricing", title: "What hand-poured candles sell for" }] as unknown as Extract<Part, { type: "tool" }>["sources"];

type Scene = { n: number; name: string; what: string; say?: string; turn?: ChatTurn; proposals?: Record<string, CardState>; foot?: React.ReactNode; error?: boolean; waiting?: string; versions?: boolean };
const ai = (id: string, parts: Part[], live = false): ChatTurn => ({ id, role: "assistant", body: "", parts, live });
const text = (t: string): Part => ({ type: "text", text: t });
const decompose = (id: string): Part => ({ type: "proposal", id, act: "studio.decompose", tier: "commit", title: "Break this into jobs", lines: ["Start a candle business", "About 5 jobs, priced from settled work"] });

const SCENES: Scene[] = [
  { n: 1, name: "A plain answer", what: "text", say: "What does a candle business need first?", turn: ai("t1", [text("A name and a look come first: a brand people remember, then recipes you have tested. The shop and the ads follow once you have photos.")]) },
  { n: 2, name: "An answer in steps", what: "text, numbered", say: "How do I start?", turn: ai("t2", [text("Here is the usual order:\n\n1. Pick a name and get a logo.\n2. Test three or four scents until they burn clean.\n3. Shoot the products.\n4. Open the shop, then run ads.")]) },
  { n: 3, name: "What the Studio looked at, and its sources", what: "tool (trail) + text + sources", say: "What do candles sell for?", turn: ai("t3", [
    { type: "tool", name: "web_search", line: "Searched what hand-poured candles sell for", rows: 6, sources: SRC },
    { type: "tool", name: "prices", line: "Read settled prices for Design and Growth", rows: 12, sources: [] },
    text("Hand-poured candles usually sell for £18 to £32. Settled design work on Pantara for a small brand is around £650.")]) },
  { n: 4, name: "Your jobs it found", what: "tool with job cards", say: "Show me my open jobs", turn: ai("t4", [{ type: "tool", name: "my_jobs", line: "Read your open jobs", rows: 1, sources: [], jobs: [JOB] }, text("You have one job open.")]) },
  { n: 5, name: "Plan rows", what: "tool with plan cards", say: "What is in the plan?", turn: ai("t5", [{ type: "tool", name: "plan", line: "Read the plan", rows: 5, sources: [], plan: BRICKS.slice(0, 3) }]) },
  { n: 6, name: "Break this into jobs, waiting on you", what: "proposal (pending)", say: "I want to start a candle business", turn: ai("t6", [text("I can break this into jobs, each priced from settled work."), decompose("p6")]), proposals: { p6: { state: "pending", says: null, href: null } } },
  { n: 7, name: "Break this into jobs, done", what: "proposal (done)", say: "Yes, break it down", turn: ai("t7", [decompose("p7")]), proposals: { p7: { state: "done", says: "Cut into 5 jobs. The plan is on the right.", href: "/studio" } } },
  { n: 8, name: "Break this into jobs, not done", what: "proposal (refused): your screenshot", say: "I want to build a website like Hape", turn: ai("t8", [decompose("p8"), text("The jobs open on the right, priced, once you confirm.")]), proposals: { p8: { state: "refused", says: "Pantara cannot break this into jobs on its own: it does not match any kind of work set up here, and it will not guess. You can still post it yourself as a single job (Post a job) and price it as you would quote.", href: null } } },
  { n: 9, name: "Break this into jobs, not now", what: "proposal (declined)", say: "Not now", turn: ai("t9", [decompose("p9"), { type: "chips", items: ["Price one job instead", "Show similar projects"] }]), proposals: { p9: { state: "declined", says: null, href: null } } },
  { n: 10, name: "Break this into jobs, ran out", what: "proposal (expired)", say: "(an old card, a day later)", turn: ai("t10", [decompose("p10")]), proposals: { p10: { state: "expired", says: null, href: null } } },
  { n: 11, name: "Post the plan (money)", what: "proposal, money tier, with bricks", say: "Post it", turn: ai("t11", [{ type: "proposal", id: "p11", act: "studio.postPlan", tier: "money", title: "Post 4 jobs to the Market", lines: ["£2,600 in all, held when each job is taken", "Launch ads stays unposted: it has no price"], bricks: BRICKS.slice(0, 4) }]), proposals: { p11: { state: "pending", says: null, href: null } } },
  { n: 12, name: "Change a job", what: "proposal with before and after", say: "Raise the logo to £700 and give it till Friday", turn: ai("t12", [{ type: "proposal", id: "p12", act: "studio.editRows", tier: "commit", title: "Change the logo job", lines: [], job: JOB, changes: [{ label: "Price", before: "£600", after: "£700" }, { label: "Due", before: "12 Dec", after: "5 Dec" }] }]), proposals: { p12: { state: "pending", says: null, href: null } } },
  { n: 13, name: "Pantara AI's jobs to make", what: "two runAiWork proposals (one card, Make all)", say: "Can Pantara AI do some of it?", turn: ai("t13", [
    { type: "proposal", id: "p13a", act: "studio.runAiWork", tier: "commit", title: "Product photos", lines: ["Studio shots of each candle", "About an hour"] },
    { type: "proposal", id: "p13b", act: "studio.runAiWork", tier: "commit", title: "Shop copy", lines: ["Names, scents and care notes for each candle", "About 20 minutes"] }]), proposals: { p13a: { state: "pending", says: null, href: null }, p13b: { state: "pending", says: null, href: null } } },
  { n: 14, name: "A receipt (done)", what: "did, ok, with the plan in one line", say: "Make the shop £1,000", turn: ai("t14", [{ type: "did", act: "studio.editRows", says: "The online shop is £1,000 now.", ok: true, href: "/studio" }, { type: "board", sections: ["summary"], board: BOARD, compact: true }]) },
  { n: 15, name: "A receipt (not done)", what: "did, not ok", say: "Post the ads job", turn: ai("t15", [{ type: "did", act: "jobs.post", says: "Launch ads has no price yet, so it was not posted.", ok: false }]) },
  { n: 16, name: "The plan board", what: "board (summary, phases, bricks)", say: "Show me the plan", turn: ai("t16", [{ type: "board", sections: ["summary", "phases", "unpriced", "bricks"], board: BOARD }]) },
  { n: 17, name: "What the plan costs", what: "chart, plan_cost", say: "What does it cost?", turn: ai("t17", [{ type: "chart", chart: { kind: "plan_cost", planId: "demo-plan", title: "What the plan costs", currency: "GBP", total: "260000", otherCurrency: [], bars: BRICKS.map((b) => ({ seq: b.seq, title: b.title, value: b.price, fieldName: b.fieldName, phase: b.phase })) } }]) },
  { n: 18, name: "What this work settles at", what: "chart, prices", say: "Is £600 fair for a logo?", turn: ai("t18", [{ type: "chart", chart: { kind: "prices", title: "What design work settles at", currency: "GBP", rows: [{ fieldId: "DS", fieldName: "Design", n: 14, p25: "40000", p50: "62000", p75: "90000", mine: true }, { fieldId: "GR", fieldName: "Growth", n: 9, p25: "30000", p50: "55000", p75: "80000", mine: false }], marker: { label: "Your logo", value: "60000", fieldId: "DS" } } }, text("£600 sits right in the middle of what design work settles at.")]) },
  { n: 19, name: "A bar chart from your rows", what: "chart, bars", say: "Which of my jobs cost most?", turn: ai("t19", [{ type: "chart", chart: { kind: "bars", title: "Your plan by price", unit: "money", currency: "GBP", rows: BRICKS.filter((b) => b.price).map((b) => ({ label: b.title, value: b.price! })) } }]) },
  { n: 20, name: "The next step", what: "next", say: "What now?", turn: ai("t20", [{ type: "next", planId: "demo-plan", title: "Brand name and logo", why: "Everything else waits on the name.", go: { label: "Post it", say: "Post the logo job" } }]) },
  { n: 21, name: "A template offered", what: "template", say: "I want to open a shop", turn: ai("t21", [text("There is a template for this."), { type: "template", label: "online-shop", title: "Open an online shop", jobs: 9, questions: 5 }]) },
  { n: 22, name: "What a search found", what: "results", say: "Find candle brands like mine", turn: ai("t22", [{ type: "results", title: "Candle brands that sell well online", best: 0, items: [
    { name: "Boy Smells", url: "https://boysmells.com", host: "boysmells.com", image: null, facts: [{ label: "Price", value: "$36 to $44" }, { label: "Sold", value: "Online and in stores" }], note: "A strong look and gender-neutral scents." },
    { name: "Diptyque", url: "https://diptyqueparis.com", host: "diptyqueparis.com", image: null, facts: [{ label: "Price", value: "£55 to £75" }], note: null }] }]) },
  { n: 23, name: "Pantara AI making a piece (running)", what: "work, running", say: "Make the product photos", turn: ai("t23", [{ type: "work", workId: "01a21300-0000-7000-8000-00000000d002" }]) },
  { n: 24, name: "Pantara AI's piece (done)", what: "work, done", say: "(when it lands)", turn: ai("t24", [{ type: "work", workId: "01a21300-0000-7000-8000-00000000d001" }]) },
  { n: 25, name: "A picture and a file it made", what: "image + file", say: "Draw a label and write the care card", turn: ai("t25", [{ type: "image", fileId: "demo-image", name: "label.png" }, { type: "file", fileId: "demo-file", name: "care-card.pdf", mime: "application/pdf", bytes: 48213 }]) },
  { n: 26, name: "Questions to answer", what: "ask (the panel at the foot)", say: "Plan my candle business", turn: ai("t26", [text("A few questions first, so the plan fits.")]),
    foot: <AskChips ask={{ type: "ask", skip: "Go with what is usual", questions: [{ q: "Where will you sell?", options: ["Online only", "Markets and fairs", "Shops"] }, { q: "How many scents to start?", options: ["3", "5", "8 or more"] }] }} send={() => {}} scope="preview" /> },
  { n: 27, name: "Next steps as chips", what: "chips (at the foot)", say: "Thanks", turn: ai("t27", [text("Anything else?")]),
    foot: <div className="flex gap-2 flex-wrap" aria-label="Next steps">{["Post the logo job", "Show me the plan", "Find suppliers"].map((c) => <button key={c} type="button" className={CHIP}>{c}</button>)}</div> },
  { n: 28, name: "Thinking", what: "waiting", say: "Plan my candle business", waiting: "Reading what candles sell for" },
  { n: 29, name: "A failed answer", what: "error + Retry", say: "hi i want to start a company", turn: ai("t29", [text("That did not go through. Try again.")]), error: true },
  { n: 30, name: "An edited message, two versions", what: "member message with Edit and ‹ 1 / 2 ›", say: "i want to start a candle business in leeds", turn: ai("t30", [text("Leeds has good weekend markets; start there before a shop.")]), versions: true },
];

export function StudioPreview() {
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      <header className="grid gap-1.5">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Studio preview</h1>
        <p className="text-[14px] text-ink-2 max-w-[70ch]">Every action and reaction the Studio&apos;s conversation draws, with sample rows. Each scene is the member&apos;s message and the Studio&apos;s answer, exactly as the Studio lays them out. Local only.</p>
      </header>
      <nav aria-label="Scenes" className="flex flex-wrap gap-1.5">{SCENES.map((s) => <a key={s.n} href={`#scene-${s.n}`} className="inline-flex items-center h-8 px-3 rounded-full bg-sunk text-[12.5px] font-semibold text-ink-2 hover:bg-[color:var(--tint-brand)] hover:text-ink">{s.n}. {s.name}</a>)}</nav>
      <div className="grid gap-5">
        {SCENES.map((s) => (
          <section key={s.n} id={`scene-${s.n}`} aria-label={`Scene ${s.n}`} className="rounded-[22px] border border-line bg-paper scroll-mt-20 overflow-hidden">
            <div className="flex items-baseline justify-between gap-3 flex-wrap px-5 py-3 border-b border-line bg-surface">
              <h2 className="text-[15px] font-semibold"><span className="text-ink-3 tabular-nums mr-1.5">{s.n}</span>{s.name}</h2>
              <span className="text-[12px] text-ink-3">{s.what}</span>
            </div>
            {/* the conversation's own markup (StudioChat): the member on the right in ink, the Studio on the left under its mark */}
            <ol className="grid gap-6 px-4 py-6 w-full max-w-[760px] mx-auto">
              {s.say && (
                <li className="justify-self-end max-w-[85%] grid justify-items-end gap-1">
                  <div className="rounded-[20px] rounded-br-[6px] bg-ink text-paper px-4 py-2.5 text-[14.5px] whitespace-pre-wrap break-words">{s.say}</div>
                  <span className="flex items-center gap-3">
                    {s.versions && <Versions v={{ at: 1, of: 2, ids: ["a", null] }} disabled={false} onGo={() => {}} />}
                    <button type="button" className="text-[12px] text-ink-3 hover:text-ink underline underline-offset-2"><span aria-hidden>✎ </span>Edit</button>
                  </span>
                </li>
              )}
              {s.turn && (
                <li className="grid gap-3 min-w-0">
                  <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-ink-2"><Mark size={20} />Studio</span>
                  <Turn t={s.turn} threadId={null} latest proposals={s.proposals ?? {}} onChip={() => {}} busy={false} />
                  {s.error && <button type="button" className="justify-self-start text-[12px] text-ink-3 hover:text-ink underline underline-offset-2"><span aria-hidden>↻ </span>Retry</button>}
                </li>
              )}
              {s.waiting && <li className="grid"><Waiting status={s.waiting} secs={4} stage /></li>}
            </ol>
            {s.foot && <div className="px-4 pb-6 w-full max-w-[760px] mx-auto grid gap-2">{s.foot}</div>}
          </section>
        ))}
      </div>
    </div>
  );
}
