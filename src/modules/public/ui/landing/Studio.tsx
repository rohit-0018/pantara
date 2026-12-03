"use client";
// Try the Studio (the user, 2026-12-01: "the third section, with an animated input and it breaking down jobs"; then "not clean"). Beside
// the heading, the goals to try as a short list; beside them a Studio window as the product draws it, a conversation: the goal types itself
// into the composer and goes up as the visitor's message, the mark works for a moment, and Pantara AI's answer comes back as the plan, its
// jobs sliding in one under another (each with its field, its price, and a tag when Pantara AI makes it), the sum beneath. It plays the
// goals in turn, the one playing lit in the list, until the visitor types their own or picks one. It is an example and says so: here the
// cut is a few kinds of work matched in the sentence, not Pantara AI, which a visitor reaches by joining. Reduced motion: no typing, no
// slides. 2026-12-03 (the user: "the ones that can be done by Pantara and not be done, highlight those"; "list every AI model"; "have your
// AI do exactly what you wanted it to do"): every job wears whether Pantara AI makes it or the market does, with the count of each, the
// two named beside the goals; and under the window every model the Studio runs on, rising in one after another (./offer).
// 2026-12-03, later (the user: "there are lots of jobs that are generated not just 4, so show multiple here as well"): the answer is the
// whole plan, fifteen or so jobs, streaming in one after another into a window of four rows that follows the newest, then glides through
// the list by itself; the counts and the sums count up with the rows. The switchboard below is its own component, memoised, so the typing
// above never re-renders it, and its bar is one element moved by transform (it was a shared-layout bar that measured every big row on
// every render, which the user felt as lag).
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, m, useInView, useReducedMotion } from "motion/react";
import { Mark, MarkThinking } from "@/ui/Mark";
import { Icon, type IconName } from "@/ui/icons";
import { Cta, EASE, Eyebrow, Fill } from "./Bits";
import { MODELS, PICK_BY_JOB, SKILLS } from "./offer";
import "./landing-b.css";

export type Job = { field: string; hue: string; title: string; price: string; ai?: boolean };

// the kinds of work an example knows, each by the words that name it, the lead job and the jobs that follow from it in a whole plan
const KINDS: { keys: string[]; job: Job; more: Job[] }[] = [
  { keys: ["site", "website", "landing", "page", "web"], job: { field: "Front End", hue: "var(--color-d-fe)", title: "Landing page with a waitlist", price: "35 credits", ai: true },
    more: [{ field: "Front End", hue: "var(--color-d-fe)", title: "Words for every page", price: "10 credits", ai: true }, { field: "Front End", hue: "var(--color-d-fe)", title: "Booking and contact forms", price: "£600" },
      { field: "Infrastructure", hue: "var(--color-d-in)", title: "Domain, hosting and email", price: "£250" }] },
  { keys: ["app", "mobile", "ios", "android", "product"], job: { field: "Front End", hue: "var(--color-d-fe)", title: "First version of the app", price: "£8,000" },
    more: [{ field: "Design", hue: "var(--color-d-ds)", title: "App screens to agree on", price: "30 credits", ai: true }, { field: "Front End", hue: "var(--color-d-fe)", title: "App store listing", price: "£400" },
      { field: "Infrastructure", hue: "var(--color-d-in)", title: "Accounts and the backend", price: "£3,500" }] },
  { keys: ["audit", "contract", "token", "solidity", "chain", "wallet"], job: { field: "Security & Audit", hue: "var(--color-d-sc)", title: "Audit the token contract", price: "£6,500" },
    more: [{ field: "Security & Audit", hue: "var(--color-d-sc)", title: "Fuzz the contract", price: "£2,400" }, { field: "Protocol", hue: "var(--color-d-rs)", title: "Gas review", price: "£1,200" },
      { field: "Mechanism", hue: "var(--color-d-cp)", title: "Token supply model", price: "40 credits", ai: true }, { field: "Security & Audit", hue: "var(--color-d-sc)", title: "Bug bounty page", price: "10 credits", ai: true }] },
  { keys: ["brand", "logo", "design", "identity", "coffee", "shop", "cafe", "store"], job: { field: "Design", hue: "var(--color-d-ds)", title: "Logo and brand guide", price: "25 credits", ai: true },
    more: [{ field: "Design", hue: "var(--color-d-ds)", title: "Signs and menu boards", price: "£800" }, { field: "Design", hue: "var(--color-d-ds)", title: "Packaging and cups", price: "£650" },
      { field: "Design", hue: "var(--color-d-ds)", title: "Photos of the shop", price: "£500" }, { field: "Design", hue: "var(--color-d-ds)", title: "Opening posters", price: "15 credits", ai: true }] },
  { keys: ["launch", "market", "growth", "social", "ads", "customers", "users"], job: { field: "Growth", hue: "var(--color-d-gr)", title: "Launch thread and outreach", price: "£900" },
    more: [{ field: "Growth", hue: "var(--color-d-gr)", title: "Launch day posts", price: "15 credits", ai: true }, { field: "Growth", hue: "var(--color-d-gr)", title: "Local press list", price: "£400" },
      { field: "Growth", hue: "var(--color-d-gr)", title: "Opening week offer", price: "5 credits", ai: true }] },
  { keys: ["raise", "invest", "funding", "seed", "pitch", "deck"], job: { field: "Capital", hue: "var(--color-d-cp)", title: "Pitch deck for the raise", price: "20 credits", ai: true },
    more: [{ field: "Capital", hue: "var(--color-d-cp)", title: "Financial model", price: "25 credits", ai: true }, { field: "Introductions", hue: "var(--color-d-pr)", title: "Five angel introductions", price: "£1,500" },
      { field: "Legal", hue: "var(--color-d-le)", title: "Round documents", price: "£2,200" }, { field: "Capital", hue: "var(--color-d-cp)", title: "Monthly investor update", price: "5 credits", ai: true }] },
  { keys: ["terms", "privacy", "legal", "policy", "policies", "company", "order"], job: { field: "Legal", hue: "var(--color-d-le)", title: "Terms and privacy policy", price: "10 credits", ai: true },
    more: [{ field: "Legal", hue: "var(--color-d-le)", title: "Cookie policy", price: "5 credits", ai: true }, { field: "Legal", hue: "var(--color-d-le)", title: "Shareholder agreement", price: "£1,800" },
      { field: "Compliance", hue: "var(--color-d-sc)", title: "Data protection check", price: "£650" }] },
  { keys: ["seo", "search", "analytics", "found", "traffic"], job: { field: "Growth", hue: "var(--color-d-gr)", title: "SEO and GEO report", price: "15 credits", ai: true },
    more: [{ field: "Growth", hue: "var(--color-d-gr)", title: "Keyword plan", price: "10 credits", ai: true }, { field: "Growth", hue: "var(--color-d-gr)", title: "Business profile on maps", price: "£150" }] },
  { keys: ["research", "data", "survey", "competitors", "leeds", "city"], job: { field: "Research & Data", hue: "var(--color-d-rs)", title: "Who else is there, and what they charge", price: "£700" },
    more: [{ field: "Research & Data", hue: "var(--color-d-rs)", title: "Prices against typical", price: "10 credits", ai: true }, { field: "Research & Data", hue: "var(--color-d-rs)", title: "Foot traffic count", price: "£450" }] },
];
/** what any plan ends with, whatever it names */
const ALWAYS: Job[] = [
  { field: "Research & Data", hue: "var(--color-d-rs)", title: "Plan and timeline", price: "5 credits", ai: true },
  { field: "Capital", hue: "var(--color-d-cp)", title: "Budget in a spreadsheet", price: "10 credits", ai: true },
  { field: "Research & Data", hue: "var(--color-d-rs)", title: "Weekly progress report", price: "5 credits", ai: true },
];
// a sentence that names none of them still comes back as a plan: the brief, the first look, the build
const FALLBACK: Job[] = [
  { field: "Research & Data", hue: "var(--color-d-rs)", title: "Turn the goal into a brief", price: "5 credits", ai: true },
  { field: "Design", hue: "var(--color-d-ds)", title: "First designs to agree on", price: "£900" },
  { field: "Front End", hue: "var(--color-d-fe)", title: "Build the first version", price: "£4,000" },
];
export const EXAMPLES = [
  "Launch our wallet's landing page and get the token contract audited.",
  "Open a coffee shop in Leeds with a brand, a site and a launch.",
  "Raise a pre-seed round and get our terms and privacy in order.",
];
const PICKS = [{ label: "A wallet launch", hue: "var(--color-d-sc)" }, { label: "A coffee shop in Leeds", hue: "var(--color-d-ds)" }, { label: "A pre-seed raise", hue: "var(--color-d-cp)" }];

/** The plan an example comes back as: a job for each kind of work the sentence names (four at most), the fallback when it names few. */
export function cut(goal: string): Job[] {
  const g = goal.toLowerCase();
  const hits = KINDS.filter((k) => k.keys.some((w) => g.includes(w))).map((k) => k.job);
  const plan = hits.length >= 2 ? hits : [...hits, ...FALLBACK.filter((f) => !hits.some((h) => h.title === f.title))];
  return plan.slice(0, 4);
}
/** The whole plan an example comes back as: the lead jobs first, then what follows from each kind named, then what every plan ends with;
 *  eighteen at most, each once. */
export function plan(goal: string): Job[] {
  const g = goal.toLowerCase();
  const hits = KINDS.filter((k) => k.keys.some((w) => g.includes(w)));
  const all = [...cut(goal), ...hits.flatMap((k) => k.more), ...ALWAYS];
  return all.filter((j, i) => all.findIndex((x) => x.title === j.title) === i).slice(0, 18);
}
/** What a plan adds up to: the money held as its jobs are taken, and the credits for what Pantara AI makes. */
export function sum(jobs: Job[]) {
  const money = jobs.filter((j) => j.price.startsWith("£")).reduce((a, j) => a + Number(j.price.replace(/[£,]/g, "")), 0);
  const credits = jobs.filter((j) => j.price.endsWith("credits")).reduce((a, j) => a + Number.parseInt(j.price, 10), 0);
  return { money, credits };
}

type Phase = "idle" | "typing" | "thinking" | "plan";
const STREAM = 170; // ms between one job of the plan and the next
// the rows the plan's window shows at once: four, three on a phone, where the message above it takes three lines
const PHONE = "(max-width: 767px)";
const onPhone = (f: () => void) => { const q = matchMedia(PHONE); q.addEventListener("change", f); return () => q.removeEventListener("change", f); };
const useSeenRows = () => useSyncExternalStore(onPhone, () => (matchMedia(PHONE).matches ? 3 : 4), () => 4);
const GLIDE = 1500; // ms the window rests on a row once the whole plan is in, before it moves on
const SEND = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-[45%]"><path d="M12 19V5M6 11l6-6 6 6" /></svg>;
const GO = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[50%]"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

export function Studio() {
  const win = useRef<HTMLDivElement>(null);
  const seen = useInView(win, { margin: "-20% 0px" });
  const still = !!useReducedMotion();
  const [text, setText] = useState(""); // in the composer
  const [sent, setSent] = useState<string | null>(null); // the message gone up
  const [phase, setPhase] = useState<Phase>("idle");
  const [jobs, setJobs] = useState<Job[]>([]);
  // the plan streams in a job at a time; once it is all in, the window glides down it a row at a time and back to the top
  const [shown, setShown] = useState(0);
  const [glide, setGlide] = useState(0);
  const SEEN_ROWS = useSeenRows();
  const [on, setOn] = useState<number | null>(0); // the goal from the list being played
  const [auto, setAuto] = useState(true); // plays the goals until the visitor takes over
  const wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // the goals, in turn: typed, sent, thought over, answered, held a while, then the next
  useEffect(() => {
    if (!seen || !auto) return;
    let t: ReturnType<typeof setTimeout> | undefined, alive = true;
    const later = (ms: number, f: () => void) => { t = setTimeout(() => { if (alive) f(); }, ms); };
    const play = (k: number) => {
      const goal = EXAMPLES[k % EXAMPLES.length]!;
      setOn(k % EXAMPLES.length); setSent(null); setJobs([]); setText(""); setPhase("typing");
      let i = 0;
      const type = () => { i = still ? goal.length : i + 1; setText(goal.slice(0, i)); if (i < goal.length) later(26 + Math.random() * 28, type); else later(450, send); };
      const send = () => { setSent(goal); setText(""); setPhase("thinking"); later(still ? 0 : 1100, answer); };
      const answer = () => { const p = plan(goal); setJobs(p); setShown(still ? p.length : 0); setGlide(0); setPhase("plan"); later(p.length * STREAM + 6500, () => play(k + 1)); };
      later(500, type);
    };
    later(0, () => play(0));
    return () => { alive = false; clearTimeout(t); };
  }, [seen, auto, still]);
  useEffect(() => () => clearTimeout(wait.current), []);
  const take = () => { if (auto) { setAuto(false); setOn(null); setPhase("idle"); } }; // the visitor's turn: the goals stop playing
  const go = (goal: string, pick: number | null = null) => {
    if (goal.trim().length < 4) return;
    setAuto(false); setOn(pick); setSent(goal.trim()); setText(""); setJobs([]); setPhase("thinking");
    clearTimeout(wait.current);
    wait.current = setTimeout(() => { const p = plan(goal); setJobs(p); setShown(still ? p.length : 0); setGlide(0); setPhase("plan"); }, still ? 0 : 1000);
  };
  useEffect(() => {
    if (!jobs.length || still) return;
    let n = 0;
    const id = window.setInterval(() => { n += 1; setShown(n); if (n >= jobs.length) window.clearInterval(id); }, STREAM);
    return () => window.clearInterval(id);
  }, [jobs, still]);
  const done = jobs.length > 0 && shown >= jobs.length;
  useEffect(() => {
    if (!done || still || jobs.length <= SEEN_ROWS) return;
    const stops = jobs.length - SEEN_ROWS;
    const id = window.setInterval(() => setGlide((g) => (g + 1) % (stops + 1)), GLIDE);
    return () => window.clearInterval(id);
  }, [done, still, jobs.length, SEEN_ROWS]);
  const view = done ? (glide === 0 ? Math.max(0, jobs.length - SEEN_ROWS) : glide - 1) : Math.max(0, shown - SEEN_ROWS);
  const out = jobs.slice(0, shown);
  const { money, credits } = sum(out);
  return (
    <section id="studio" aria-labelledby="lp-studio-h" className="grid gap-[calc(var(--u)*56)]">
      <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)] gap-[calc(var(--u)*28)] items-end">
        <div className="grid gap-[calc(var(--u)*20)] justify-items-start">
          <Eyebrow>Try the Studio</Eyebrow>
          <Fill kind="rise" id="lp-studio-h" lines={["Say it in a sentence.", "Watch it become jobs."]} className="lp-display lp-d2" />
        </div>
        <p className="lp-lead text-ink-2 lg:justify-self-end max-w-[calc(var(--u)*440)]">Type what you want done. The Studio cuts it into jobs and shows which ones Pantara AI takes on.</p>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] gap-[calc(var(--u)*40)] lg:gap-[calc(var(--u)*64)] items-center">
      <div className="grid gap-[calc(var(--u)*20)] content-center justify-items-start">
        <p className="lp-sm font-semibold text-ink-3">Pick a goal, or type your own</p>
        <ul aria-label="Goals to try" className="grid gap-[calc(var(--u)*8)] w-full max-w-[calc(var(--u)*440)]">
          {PICKS.map((p, i) => (
            <li key={p.label}>
              <button type="button" onClick={() => go(EXAMPLES[i]!, i)} data-on={on === i || undefined} className="lp-goal w-full flex items-center gap-[calc(var(--u)*12)] text-left">
                <span aria-hidden className="size-[calc(var(--u)*14)] shrink-0 rounded-[30%]" style={{ background: p.hue }} />
                <span className="lp-body font-semibold flex-1">{p.label}</span>
                <span aria-hidden className="lp-goal-go grid place-items-center size-[calc(var(--u)*30)] rounded-full">{GO}</span>
              </button>
            </li>
          ))}
        </ul>
        {/* who does what: Pantara AI's own work, and the market's */}
        <ul aria-label="Who does the work" className="lp-who flex flex-wrap items-center gap-[calc(var(--u)*8)]">
          <li className="lp-tag" data-who="ai"><Mark size={12} className="size-[max(11px,calc(var(--u)*13))]" />Pantara AI makes it</li>
          <li aria-hidden className="lp-xs font-semibold text-ink-3">or</li>
          <li className="lp-tag" data-who="market">The market does it</li>
        </ul>
        <div className="pt-[calc(var(--u)*6)]"><Cta href="/join" tone="ink">Join to do it for real</Cta></div>
      </div>
      {/* the Studio window: the visitor's message, Pantara AI's plan, the composer */}
      <m.div ref={win} className="lp-app grid grid-rows-[auto_minmax(0,1fr)_auto]" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.9, ease: EASE }}>
        <div className="lp-app-head flex items-center justify-between gap-[calc(var(--u)*12)]">
          <span className="lp-sm inline-flex items-center gap-[calc(var(--u)*10)] font-semibold text-ink"><Mark size={22} className="size-[max(20px,calc(var(--u)*24))]" />The Studio</span>
          <span className="lp-xs font-semibold text-ink-3">An example</span>
        </div>
        <div className="lp-app-body grid content-start gap-[calc(var(--u)*14)]" aria-live="polite">
          <AnimatePresence mode="popLayout">
            {sent && (
              <m.p key={sent} className="lp-bubble lp-sm justify-self-end" initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45, ease: EASE }}>{sent}</m.p>
            )}
          </AnimatePresence>
          {phase === "thinking" && (
            <m.span className="lp-sm inline-flex items-center gap-[calc(var(--u)*10)] text-ink-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
              <MarkThinking size={22} task />Cutting it into jobs
            </m.span>
          )}
          {jobs.length > 0 && (
            <div className="grid gap-[calc(var(--u)*8)]">
              <m.span className="lp-xs flex flex-wrap items-center gap-[calc(var(--u)*8)] font-semibold text-ink-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><Mark size={16} className="size-[max(14px,calc(var(--u)*16))]" />The plan, <span className="tabular-nums">{out.length}</span> jobs
                <span className="lp-tag tabular-nums" data-who="ai">{out.filter((j) => j.ai).length} by Pantara AI</span><span className="lp-tag tabular-nums" data-who="market">{out.filter((j) => !j.ai).length} on the market</span></m.span>
              <div className="lp-plan-view" style={{ "--rows": SEEN_ROWS } as React.CSSProperties}>
                <ul className="lp-plan-list" style={{ "--n": view } as React.CSSProperties}>
                  {out.map((j) => (
                    <m.li key={j.title} className="lp-job grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[calc(var(--u)*12)]"
                      initial={still ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
                      <span className="grid min-w-0">
                        <span className="lp-sm font-semibold text-ink truncate">{j.title}</span>
                        <span className="flex items-center gap-[calc(var(--u)*8)] min-w-0"><span className="lp-xs text-ink-3 truncate">{j.field}</span><span className="lp-tag shrink-0" data-who={j.ai ? "ai" : "market"}>{j.ai ? "Pantara AI" : "Market"}</span></span>
                      </span>
                      <span className="lp-sm font-semibold text-ink tabular-nums">{j.price}</span>
                    </m.li>
                  ))}
                </ul>
              </div>
              <p className="lp-xs flex flex-wrap justify-between gap-x-[calc(var(--u)*16)] gap-y-1 pt-[calc(var(--u)*4)] text-ink-2">
                <span>{money > 0 ? <>Held as they are taken <b className="text-ink font-semibold tabular-nums">£{money.toLocaleString("en-GB")}</b></> : "Nothing to hold yet"}</span>
                {credits > 0 && <span>Pantara AI <b className="text-ink font-semibold tabular-nums">{credits} credits</b></span>}
              </p>
            </div>
          )}
        </div>
        <form className="lp-composer flex items-end gap-[calc(var(--u)*10)]" onSubmit={(e) => { e.preventDefault(); go(text); }}>
          <label className="relative grid flex-1 min-w-0">
            <span aria-hidden className="lp-composer-text">{text ? text : <span className="text-ink-3">What do you want done?</span>}{phase === "typing" || phase === "idle" ? <span className="lp-caret" /> : null}</span>
            <textarea value={text} rows={1} aria-label="What do you want done?" spellCheck={false} className="lp-composer-text lp-composer-input"
              onFocus={take} onChange={(e) => { take(); setText(e.target.value); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(text); } }} />
          </label>
          <m.button type="submit" aria-label="Cut it into jobs" className="lp-send grid place-items-center shrink-0 rounded-full cursor-pointer" animate={phase === "thinking" ? { scale: [1, 0.84, 1] } : { scale: 1 }} transition={{ duration: 0.35 }} whileTap={{ scale: 0.9 }}>{SEND}</m.button>
        </form>
      </m.div>
      </div>
      <Models />
    </section>
  );
}

const LOCK = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-full"><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
const TURN_MODEL = 2600; // how long the switchboard rests on a model before it moves on by itself

/** Every model the Studio runs on, as a switchboard on the ink (the user, 2026-12-03: "restyle this, this section looks normal"): the names
 *  large down one side, a bar in the brand's colour sliding to the one picked; beside them the Studio's own model switch with a message to
 *  that model and what it is best at. It moves down the board by itself while in view, until a reader points at a name; a member picks
 *  one per conversation. Memoised (it takes no props), so the Studio's typing above never re-renders it; the bar is one element under the
 *  rows, moved to the picked row's place by transform, its place read once per pick and on resize. Under reduced motion the bar jumps and
 *  nothing turns. 2026-12-04 (Kirill: "highlight privacy and what different models could be used for when optimised within the platform ...
 *  a spread, some better at design, some at decomposition, some private"): the card shows the picked model's spread as bars and what Pantara
 *  uses it for, a private one says it keeps nothing; under the board, the spread by job: each kind of work with the models at their best at
 *  it, and pointing at one lights those models on the board (one state change per job, not per frame). */
const Models = memo(function Models() {
  const still = !!useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { margin: "-25% 0px" });
  const board = useRef<HTMLUListElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const shown = useInView(board, { once: true, margin: "-40px" }); // the names rise when the board comes in: inside their masks they are never seen themselves
  const [on, setOn] = useState(0);
  const [held, setHeld] = useState(false);
  const [job, setJob] = useState<number | null>(null); // the kind of work pointed at under the board: its models lit
  useEffect(() => {
    if (still || held || job !== null || !seen) return;
    const id = window.setInterval(() => setOn((i) => (i + 1) % MODELS.length), TURN_MODEL);
    return () => window.clearInterval(id);
  }, [still, held, job, seen]);
  // the bar to the picked row: its top and height read from the row, written straight to the bar's style (no render for it)
  const place = useCallback(() => {
    const row = board.current?.children[on] as HTMLElement | undefined, b = bar.current;
    if (!row || !b) return;
    b.style.transform = `translate3d(0, ${row.offsetTop}px, 0)`;
    b.style.height = `${row.offsetHeight}px`;
    b.style.opacity = "1";
  }, [on]);
  useLayoutEffect(place, [place]);
  useEffect(() => {
    const ul = board.current;
    if (!ul || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => place());
    ro.observe(ul);
    return () => ro.disconnect();
  }, [place]);
  const md = MODELS[on]!;
  const pick = (i: number) => { setHeld(true); setOn(i); };
  const lit = job === null ? null : new Set(PICK_BY_JOB[job]!.models);
  const rise = (i: number) => (still ? {} : { initial: { y: "105%" }, animate: shown ? { y: "0%" } : undefined, transition: { duration: 0.9, ease: EASE, delay: 0.1 + i * 0.06 } });
  return (
    <m.div ref={box} className="lp-sw" initial={still ? false : { clipPath: "inset(8% 4% 8% 4% round calc(var(--u) * 40))" }} whileInView={{ clipPath: "inset(0% 0% 0% 0% round calc(var(--u) * 40))" }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 1.1, ease: EASE }}>
      {/* the two columns in their own box, so the side that sticks stops above the spread by job instead of sliding over it */}
      <div className="lp-sw-top">
      <div className="lp-sw-side">
        <span className="lp-sw-kicker">{MODELS.length} models · you pick one for each conversation</span>
        <h3 className="lp-sw-h">Have your AI do exactly what you wanted it to do.</h3>
        <p className="lp-sw-private"><span aria-hidden className="lp-sw-lock">{LOCK}</span>Private models keep nothing and never train on your work. Pick one for any conversation.</p>
        {/* the Studio's model switch and a message to the model picked: the old one leaves before the new one comes, so they never overlap */}
        <div className="lp-sw-app" aria-live="polite">
          <span className="lp-sw-switch"><Mark size={16} className="size-[max(14px,calc(var(--u)*18))]" /><span className="lp-sw-switch-name">{md.name}</span><span aria-hidden className="lp-sw-chev">⌄</span></span>
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={md.name} className="grid gap-[calc(var(--u)*10)]" initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } }} exit={still ? undefined : { opacity: 0, y: -8, transition: { duration: 0.14, ease: "easeIn" } }}>
              <p className="lp-sw-ask">{md.ask}</p>
              <p className="lp-sw-best"><span className="lp-sw-best-k">Best at</span>{md.best}</p>
              <p className="lp-sw-use"><span className="lp-sw-best-k">In Pantara</span>{md.use}</p>
            </m.div>
          </AnimatePresence>
          {/* its spread: one bar a skill, filled to its strength. The bars stay mounted and only their scale changes (CSS moves it), so a pick
              swaps no elements and starts no animations of its own */}
          <ul className="lp-sw-spread" aria-label={`What ${md.name} is good for`}>
            {SKILLS.map((k) => (
              <li key={k.key} className="lp-sw-skill">
                <span className="lp-sw-skill-k">{k.label}</span>
                <span aria-hidden className="lp-sw-track"><span className="lp-sw-fill" data-skill={k.key} style={{ transform: `scaleX(${md.strengths[k.key] / 3})` }} /></span>
                <span className="sr-only">{md.strengths[k.key]} of 3</span>
              </li>
            ))}
          </ul>
          <p className="lp-sw-keeps" data-on={md.private || undefined} aria-hidden={!md.private}><span aria-hidden className="lp-sw-lock">{LOCK}</span>Private, keeps no data</p>
        </div>
      </div>
      <div className="lp-sw-wrap">
      <span ref={bar} aria-hidden className="lp-sw-bar" />
      <ul ref={board} aria-label="The models the Studio runs on" className="lp-sw-board" onPointerLeave={() => setHeld(false)}>
        {MODELS.map((x, i) => (
          <li key={x.name} data-lit={lit ? (lit.has(x.name) ? "on" : "off") : undefined}>
            <button type="button" aria-pressed={on === i} onPointerEnter={() => { if (on !== i) pick(i); }} onFocus={() => pick(i)} onClick={() => pick(i)} className="lp-sw-row">
              <span className="lp-sw-n tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <span className="lp-sw-mask"><m.span className="lp-sw-name" {...rise(i)}>{x.name}</m.span></span>
              <span className="lp-sw-maker">{x.maker}</span>
              {x.note && <span className="lp-sw-note">{x.note}</span>}
            </button>
          </li>
        ))}
      </ul>
      </div>
      </div>
      {/* the spread by job: each kind of work and the models at their best at it; pointing at one lights them on the board */}
      <div className="lp-sw-jobs">
        <span className="lp-sw-jobs-h">Pick by job</span>
        <ul className="lp-sw-jobs-list" onPointerLeave={() => setJob(null)}>
          {PICK_BY_JOB.map((j, i) => {
            const [top, ...also] = j.picks;
            return (
              <li key={j.label} className="lp-sw-job-li" style={{ "--i": i } as React.CSSProperties}>
                {/* a kind of work in its colour: what it means here, the model that does it best (its strength in three steps), then the next two */}
                <button type="button" className="lp-sw-job" style={{ "--jc": j.hue, "--jk": j.ink } as React.CSSProperties} aria-pressed={job === i}
                  onPointerEnter={() => setJob(i)} onFocus={() => setJob(i)} onBlur={() => setJob(null)}
                  onClick={() => { const at = MODELS.findIndex((m) => m.name === top?.name); if (at >= 0) pick(at); }}>
                  <span className="lp-sw-job-head">
                    <span aria-hidden className="lp-sw-job-icon">{j.key === "private" ? <span className="lp-sw-lock">{LOCK}</span> : <Icon name={j.icon as IconName} size={18} />}</span>
                    <span className="grid min-w-0"><span className="lp-sw-job-k">{j.label}</span><span className="lp-sw-job-line">{j.line}</span></span>
                  </span>
                  {top && (
                    <span className="lp-sw-job-top">
                      <span className="lp-sw-job-tag">{j.key === "private" ? "Private model" : "Top pick"}</span>
                      <b className="lp-sw-job-name">{top.name}</b>
                      {j.key !== "private" && <span aria-label={`Strength ${top.score} of 3`} className="lp-sw-job-meter">{[1, 2, 3].map((n) => <span key={n} data-on={n <= top.score || undefined} />)}</span>}
                    </span>
                  )}
                  {also.length > 0 && <span className="lp-sw-job-also"><span className="lp-sw-job-also-k">Also good</span>{also.map((m) => <span key={m.name} className="lp-sw-chip">{m.name}</span>)}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </m.div>
  );
});
