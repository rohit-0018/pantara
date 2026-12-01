"use client";
// Try the Studio (the user, 2026-12-01: "the third section, with an animated input and it breaking down jobs"; then "not clean"). Beside
// the heading, the goals to try as a short list; beside them a Studio window as the product draws it, a conversation: the goal types itself
// into the composer and goes up as the visitor's message, the mark works for a moment, and Pantara AI's answer comes back as the plan, its
// jobs sliding in one under another (each with its field, its price, and a tag when Pantara AI makes it), the sum beneath. It plays the
// goals in turn, the one playing lit in the list, until the visitor types their own or picks one. It is an example and says so: here the
// cut is a few kinds of work matched in the sentence, not Pantara AI, which a visitor reaches by joining. Reduced motion: no typing, no
// slides.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m, useInView, useReducedMotion } from "motion/react";
import { Mark, MarkThinking } from "@/ui/Mark";
import { Cta, EASE, Eyebrow, Fill } from "./Bits";

export type Job = { field: string; hue: string; title: string; price: string; ai?: boolean };

// the kinds of work an example knows, each by the words that name it
const KINDS: { keys: string[]; job: Job }[] = [
  { keys: ["site", "website", "landing", "page", "web"], job: { field: "Front End", hue: "var(--color-d-fe)", title: "Landing page with a waitlist", price: "35 credits", ai: true } },
  { keys: ["app", "mobile", "ios", "android", "product"], job: { field: "Front End", hue: "var(--color-d-fe)", title: "First version of the app", price: "£8,000" } },
  { keys: ["audit", "contract", "token", "solidity", "chain", "wallet"], job: { field: "Security & Audit", hue: "var(--color-d-sc)", title: "Audit the token contract", price: "£6,500" } },
  { keys: ["brand", "logo", "design", "identity", "coffee", "shop", "cafe", "store"], job: { field: "Design", hue: "var(--color-d-ds)", title: "Logo, brand and signage", price: "£1,200" } },
  { keys: ["launch", "market", "growth", "social", "ads", "customers", "users"], job: { field: "Growth", hue: "var(--color-d-gr)", title: "Launch thread and outreach", price: "£900" } },
  { keys: ["raise", "invest", "funding", "seed", "pitch", "deck"], job: { field: "Capital", hue: "var(--color-d-cp)", title: "Pitch deck for the raise", price: "20 credits", ai: true } },
  { keys: ["terms", "privacy", "legal", "policy", "policies", "company", "order"], job: { field: "Legal", hue: "var(--color-d-le)", title: "Terms and privacy policy", price: "10 credits", ai: true } },
  { keys: ["seo", "search", "analytics", "found", "traffic"], job: { field: "Growth", hue: "var(--color-d-gr)", title: "SEO and GEO report", price: "15 credits", ai: true } },
  { keys: ["research", "data", "survey", "competitors", "leeds", "city"], job: { field: "Research & Data", hue: "var(--color-d-rs)", title: "Who else is there, and what they charge", price: "£700" } },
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
/** What a plan adds up to: the money held as its jobs are taken, and the credits for what Pantara AI makes. */
export function sum(jobs: Job[]) {
  const money = jobs.filter((j) => j.price.startsWith("£")).reduce((a, j) => a + Number(j.price.replace(/[£,]/g, "")), 0);
  const credits = jobs.filter((j) => j.price.endsWith("credits")).reduce((a, j) => a + Number.parseInt(j.price, 10), 0);
  return { money, credits };
}

type Phase = "idle" | "typing" | "thinking" | "plan";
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
      const answer = () => { setJobs(cut(goal)); setPhase("plan"); later(5000, () => play(k + 1)); };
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
    wait.current = setTimeout(() => { setJobs(cut(goal)); setPhase("plan"); }, still ? 0 : 1000);
  };
  const { money, credits } = sum(jobs);
  return (
    <section id="studio" aria-labelledby="lp-studio-h" className="grid gap-[calc(var(--u)*56)]">
      <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)] gap-[calc(var(--u)*28)] items-end">
        <div className="grid gap-[calc(var(--u)*20)] justify-items-start">
          <Eyebrow>Try the Studio</Eyebrow>
          <Fill kind="rise" id="lp-studio-h" lines={["Say it in a sentence.", "Watch it become jobs."]} className="lp-display lp-d2" />
        </div>
        <p className="lp-lead text-ink-2 lg:justify-self-end max-w-[calc(var(--u)*440)]">Type what you want done, or pick a goal. The Studio cuts it into jobs, prices each, and marks what Pantara AI makes itself.</p>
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
              <m.span className="lp-xs inline-flex items-center gap-[calc(var(--u)*8)] font-semibold text-ink-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><Mark size={16} className="size-[max(14px,calc(var(--u)*16))]" />Pantara AI · the plan, {jobs.length} jobs</m.span>
              <ul className="grid gap-[calc(var(--u)*6)]">
                {jobs.map((j, i) => (
                  <m.li key={j.title} className="lp-job grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-[calc(var(--u)*12)]"
                    initial={still ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.1 + i * 0.1 }}>
                    <span aria-hidden className="size-[calc(var(--u)*12)] rounded-[30%]" style={{ background: j.hue }} />
                    <span className="grid min-w-0">
                      <span className="lp-sm font-semibold text-ink truncate">{j.title}</span>
                      <span className="lp-xs text-ink-3 truncate">{j.field}{j.ai ? " · Pantara AI makes it" : ""}</span>
                    </span>
                    <span className="lp-sm font-semibold text-ink tabular-nums">{j.price}</span>
                  </m.li>
                ))}
              </ul>
              <m.p className="lp-xs flex flex-wrap justify-between gap-x-[calc(var(--u)*16)] gap-y-1 pt-[calc(var(--u)*6)] text-ink-2" initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.2 + jobs.length * 0.1 }}>
                <span>{money > 0 ? <>Held as they are taken <b className="text-ink font-semibold">£{money.toLocaleString("en-GB")}</b></> : "Nothing to hold"}</span>
                {credits > 0 && <span>Pantara AI <b className="text-ink font-semibold">{credits} credits</b></span>}
              </m.p>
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
    </section>
  );
}
