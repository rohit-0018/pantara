"use client";
// How it works (client 2026-12-01; the user: "how it works should be fantastically animated, properly"), pinned while the page scrolls
// through it: one job told as it goes, every move tied to the scroll so it plays forward and back. The sentence types itself into the
// Studio and the button presses; it breaks into three priced jobs that drop out of it; the audit is taken, the others step aside, a lock
// rises and its money drops in and the lock snaps shut; both sides tick, the lock opens, the money flies to the company that did the work,
// and a line stamps onto its record. The steps beside the scene light in turn along a rail. Every size is in the page's scale, and the
// stage also fits the window's height (landing.css .lp-fit). With reduced motion each step stands as its own still of the scene.
// 2026-12-03 (the user: "highlight that we have a high modularity engine", "hyper modularity"; on the cut card "put +27 others at bottom"):
// the engine is said as modular beside the heading, four blocks that snap apart and back together. The sentence is cut into blocks: the
// three shown drop in, then the view pulls back to the whole plan, thirty blocks, the three among them (the user: "show the 3 first, then
// zoom out and show like lots, that way it's easy to understand there are many blocks"), then closes in again on the one that is taken.
import { useRef, useState } from "react";
import { m, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { Mark } from "@/ui/Mark";
import { EASE, Eyebrow, Fill } from "./Bits";
import "./landing-b.css";

// the steps are their titles only (the user, 2026-12-03: "remove all the text in all 4 cards"); the scene beside them tells the rest. All
// of a job's life is told (the user: "I'm sure there are more steps than whatever is shown"; design/04 Job: open, accepted and held,
// delivered, confirmed by both, paid, and the line on each record)
const STEPS = [
  { title: "Say what you need" },
  { title: "It comes back priced" },
  { title: "Someone takes it" },
  { title: "The money is held" },
  { title: "The work comes in" },
  { title: "Both tick, it is paid" },
  { title: "It goes on the record" },
];
const AT = [0, 0.2, 0.42, 0.5, 0.64, 0.7, 0.9]; // where each step starts along the pinned scroll
const stepAt = (v: number) => AT.reduce((s, a, i) => (v >= a ? i : s), 0);
const SENTENCE = "Launch our landing page and audit the token contract.";
const JOBS = [
  { field: "Front End", hue: "var(--color-d-fe)", title: "Landing page with a waitlist", price: "35 credits", ai: true },
  { field: "Security & Audit", hue: "var(--color-d-sc)", title: "Audit the token contract", price: "£6,500" },
  { field: "Growth", hue: "var(--color-d-gr)", title: "Launch thread and outreach", price: "£900" },
];
/** the rest of the plan, the blocks the three shown sit among: [field, colour, title, price, made by Pantara AI] */
const OTHERS: [string, string, string, string, boolean?][] = [
  ["Design", "var(--color-d-ds)", "Brand colours and type", "20 credits", true], ["Legal", "var(--color-d-le)", "Terms of service", "15 credits", true],
  ["Legal", "var(--color-d-le)", "Privacy policy", "15 credits", true], ["Growth", "var(--color-d-gr)", "SEO and GEO scan", "30 credits", true],
  ["Front End", "var(--color-d-fe)", "Words for every page", "10 credits", true], ["Research", "var(--color-d-pr)", "Who else sells this", "25 credits", true],
  ["Security & Audit", "var(--color-d-sc)", "Fuzz the contract", "£2,400"], ["Protocol", "var(--color-d-rs)", "Gas review", "£1,200"],
  ["Mechanism", "var(--color-d-cp)", "Token supply model", "40 credits", true], ["Infrastructure", "var(--color-d-in)", "Deploy script", "£700"],
  ["Infrastructure", "var(--color-d-in)", "Monitoring and alerts", "£950"], ["Protocol", "var(--color-d-rs)", "Testnet launch", "£1,600"],
  ["Growth", "var(--color-d-gr)", "Press list", "£400"], ["Growth", "var(--color-d-gr)", "Community moderators", "£600"],
  ["Design", "var(--color-d-ds)", "Launch graphics", "20 credits", true], ["Design", "var(--color-d-ds)", "Explainer video", "£1,800"],
  ["Raising capital", "var(--color-d-cp)", "Pitch deck update", "30 credits", true], ["Raising capital", "var(--color-d-cp)", "Investor update", "10 credits", true],
  ["Introductions", "var(--color-d-pr)", "Three market makers", "£1,500"], ["Legal", "var(--color-d-le)", "Opinion on the token", "£3,200"],
  ["Compliance", "var(--color-d-sc)", "Checks for buyers", "£850"], ["Front End", "var(--color-d-fe)", "Docs site", "25 credits", true],
  ["Security & Audit", "var(--color-d-sc)", "Bug bounty page", "£500"], ["Infrastructure", "var(--color-d-in)", "Incident plan", "15 credits", true],
  ["Research", "var(--color-d-pr)", "Prices against typical", "10 credits", true], ["Growth", "var(--color-d-gr)", "Launch day posts", "15 credits", true],
  ["Front End", "var(--color-d-fe)", "Waitlist emails", "£450"],
];
// the plan is one plane of thirty blocks, three columns of ten, laid out in the scene's units; the three shown are the middle column's
// first three, where the cut drops them
const COL = 588, ROW = 94, W = 560, H = 80;
/** where each of the thirty sits in the plane, [column, row]: the three shown first, then the others around them */
const PLACE: [number, number][] = (() => {
  const rest: [number, number][] = [];
  for (let r = 0; r < 10; r++) for (let c = 0; c < 3; c++) if (!(c === 1 && r < 3)) rest.push([c, r]);
  return [[1, 0], [1, 1], [1, 2], ...rest];
})();
const TICK = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-[58%]"><path d="M5 12.5l4.5 4.5L19 7" /></svg>;

/** A length in the scene's units following the scroll: `input` positions along it map to `output` sizes. */
function useS(q: MotionValue<number>, input: number[], output: number[]) {
  const v = useTransform(q, input, output);
  return useTransform(v, (n) => `calc(var(--s) * ${n.toFixed(2)})`);
}

/** One block of the plan. The three shown drop out of the sentence into place; the others come in as the view pulls back. When the audit
 *  is taken, every other block goes as the view closes in on it. */
function Block({ q, i }: { q: MotionValue<number>; i: number }) {
  const shown = i < 3, taken = i === 1;
  const o = OTHERS[i - 3];
  const j = shown ? JOBS[i]! : { field: o![0], hue: o![1], title: o![2], price: o![3], ai: o![4] };
  const [c, r] = PLACE[i]!;
  const a = shown ? 0.2 + i * 0.03 : 0.335 + (i - 3) * 0.0018; // the three land by 0.31 and hold; the rest come in as the view pulls back
  const d = shown ? 0.05 : 0.025;
  // the three fall from the sentence (scene y 40) to their place; the others grow in where they are
  const y = useS(q, [a, a + d], [shown ? 40 - (150 + r * ROW) : 0, 0]);
  const opacity = useTransform(q, taken ? [a, a + 0.03] : [a, a + 0.02, 0.42, 0.44], taken ? [0, 1] : [0, 1, 1, 0]);
  const scale = useTransform(q, [a, a + d], [shown ? 0.55 : 0.7, 1]);
  const rotate = useTransform(q, [a, a + d], [shown ? (i % 2 ? 12 : -12) : 0, 0]);
  const paid = useTransform(q, [0.89, 0.92], [0, 1]);
  const took = useTransform(q, [0.45, 0.48, 0.86, 0.89], [0, 1, 1, 0]); // someone takes it: the company that will do it, said on the job
  const mark = useTransform(q, [0.36, 0.38, 0.42, 0.44], [0, 1, 1, 0]); // pulled back, the three shown keep an outline: these were them
  return (
    <m.div className="lp-scene-job absolute" style={{ left: `calc(var(--s) * ${c * COL})`, top: `calc(var(--s) * ${r * ROW})`, width: `calc(var(--s) * ${W})`, height: `calc(var(--s) * ${H})`, y, opacity, scale, rotate }}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-[calc(var(--s)*6)]" style={{ background: j.hue }} />
      <span className="flex items-center gap-[calc(var(--s)*8)] lp-s-xs"><span className="font-semibold text-ink-2">{j.field}</span>
        {j.ai && <span className="inline-flex items-center gap-[calc(var(--s)*5)] h-[calc(var(--s)*22)] px-[calc(var(--s)*8)] rounded-full bg-brand-soft text-brand-ink font-semibold"><Mark size={10} className="size-[calc(var(--s)*12)]" />Pantara AI makes it</span>}
        <span className="ml-auto font-display font-[800] text-ink lp-s-sm">{j.price}</span></span>
      <span className="lp-s-md font-semibold text-ink">{j.title}</span>
      {taken && <m.span aria-hidden className="absolute right-[calc(var(--s)*16)] bottom-[calc(var(--s)*12)] lp-s-xs font-semibold text-verified-deep" style={{ opacity: paid }}>Paid</m.span>}
      {taken && <m.span aria-hidden className="absolute right-[calc(var(--s)*16)] bottom-[calc(var(--s)*10)] inline-flex items-center gap-[calc(var(--s)*6)] lp-s-xs font-semibold text-ink-2" style={{ opacity: took }}><span className="grid place-items-center size-[calc(var(--s)*20)] rounded-full bg-d-sc text-white font-display font-[800]">H</span>Taken by Halide Audits</m.span>}
      {shown && <m.span aria-hidden className="absolute inset-0 rounded-[inherit] pointer-events-none shadow-[inset_0_0_0_calc(var(--s)*6)_var(--color-brand)]" style={{ opacity: mark }} />}
    </m.div>
  );
}

/** The plan as one plane under a camera: at first the middle column's three fill the scene; then it pulls back until all thirty fit under
 *  the sentence, the count said under them; then it closes in on the audit, which rises to the top when it is taken. */
const FAR = 0.31; // the pulled-back scale: three columns across the scene's width
const FAR_X = (W - (2 * COL + W) * FAR) / 2;
function Plan({ q }: { q: MotionValue<number> }) {
  const at = [0.33, 0.38, 0.42, 0.48];
  const s = useTransform(q, at, [1, FAR, FAR, 1]);
  const x = useS(q, at, [-COL, FAR_X, FAR_X, -COL]);
  const y = useS(q, at, [150, 136, 136, 30 - ROW]);
  const count = useTransform(q, [0.37, 0.39, 0.41, 0.43], [0, 1, 1, 0]);
  const countY = useS(q, [0.37, 0.39], [16, 0]);
  return (
    <>
      <m.div className="absolute left-0 top-0 origin-top-left" style={{ x, y, scale: s, zIndex: 3 }}>
        {PLACE.map((_, i) => <Block key={i} q={q} i={i} />)}
      </m.div>
      <div className="absolute inset-x-0 top-[calc(var(--s)*446)] flex justify-center" style={{ zIndex: 4 }}>
        <m.span className="lp-scene-card inline-flex items-center gap-[calc(var(--s)*12)] h-[calc(var(--s)*52)] px-[calc(var(--s)*20)] rounded-full whitespace-nowrap" style={{ opacity: count, y: countY }}>
          <span className="lp-s-sm font-semibold text-ink">3 shown, +27 others</span>
          <span className="lp-s-xs font-semibold text-ink-3">30 blocks, one plan</span>
        </m.span>
      </div>
    </>
  );
}

/** The engine, said beside the heading: four blocks that snap apart and back together, as one job splits into blocks and comes back whole. */
function Modular() {
  return (
    <p className="lp-mod">
      <span aria-hidden className="lp-mod-bricks">{[0, 1, 2, 3].map((i) => <span key={i} />)}</span>
      <b className="lp-sm font-semibold text-ink">A hyper modular engine</b>
    </p>
  );
}

/** The scene: everything placed in a 560 square, moved by the scroll (q runs 0 to 1 through the pinned stretch). */
function Scene({ q }: { q: MotionValue<number> }) {
  // the Studio's field: in, typed, pressed; it leaves when the job is taken
  const pIn = useTransform(q, [0, 0.03, 0.42, 0.48], [0, 1, 1, 0]);
  const pY = useS(q, [0, 0.03, 0.42, 0.48], [30, 0, 0, -50]);
  const typed = useTransform(q, (v) => SENTENCE.slice(0, Math.round(Math.min(1, Math.max(0, (v - 0.03) / 0.14)) * SENTENCE.length)));
  const press = useTransform(q, [0.17, 0.185, 0.2], [1, 0.82, 1]);
  const caret = useTransform(q, [0.17, 0.18], [1, 0]);
  // the lock: rises, shuts on the money, opens when both have ticked, then gives way to the record
  const lIn = useTransform(q, [0.48, 0.55, 0.86, 0.9], [0, 1, 1, 0]);
  const lY = useS(q, [0.48, 0.55], [90, 0]);
  const shackle = useS(q, [0.6, 0.63, 0.8, 0.83], [-30, 0, 0, -30]);
  const thud = useTransform(q, [0.6, 0.625, 0.65], [1, 1.07, 1]);
  const held = useTransform(q, [0.62, 0.65, 0.78, 0.81], [0, 1, 1, 0]);
  // the money: from the taken job into the lock; out of it to the company that did the work
  const cIn = useTransform(q, [0.54, 0.56, 0.6, 0.61, 0.83, 0.84, 0.89, 0.91], [0, 1, 1, 0, 0, 1, 1, 0]);
  const cX = useS(q, [0.56, 0.61, 0.83, 0.89], [420, 232, 232, 412]);
  const cY = useS(q, [0.56, 0.61, 0.83, 0.89], [52, 300, 300, 408]);
  const cS = useTransform(q, [0.56, 0.61, 0.83, 0.89], [1, 0.65, 0.65, 1]);
  // the two ticks, then the company paid, then its record
  const t1 = useTransform(q, [0.7, 0.73, 0.75], [0, 1.15, 1]);
  const t2 = useTransform(q, [0.74, 0.77, 0.79], [0, 1.15, 1]);
  const aIn = useTransform(q, [0.78, 0.82], [0, 1]);
  const aY = useS(q, [0.76, 0.8], [24, 0]);
  const paid = useTransform(q, [0.89, 0.92], [0, 1]);
  const rIn = useTransform(q, [0.91, 0.96], [0, 1]);
  const rY = useS(q, [0.91, 0.96], [70, 0]);
  const stamp = useTransform(q, [0.95, 0.97, 0.985], [0, 1.25, 1]);
  // the work comes in: the report slides in from the company doing it, while the money waits in the lock
  const dIn = useTransform(q, [0.64, 0.68, 0.86, 0.9], [0, 1, 1, 0]);
  const dX = useS(q, [0.64, 0.68], [-80, 0]);
  return (
    <div className="lp-scene relative" aria-hidden>
      <m.div className="lp-scene-card absolute left-0 top-[calc(var(--s)*20)] w-[calc(var(--s)*560)] h-[calc(var(--s)*100)] flex items-center gap-[calc(var(--s)*14)] pl-[calc(var(--s)*22)] pr-[calc(var(--s)*12)]" style={{ opacity: pIn, y: pY, zIndex: 4 }}>
        <Mark size={26} className="size-[calc(var(--s)*30)] shrink-0" />
        <span className="lp-s-lg font-semibold text-ink leading-[1.25] min-w-0 flex-1"><m.span>{typed}</m.span><m.span className="lp-caret" style={{ opacity: caret }} /></span>
        <m.span className="shrink-0 inline-flex items-center h-[calc(var(--s)*46)] px-[calc(var(--s)*18)] rounded-full bg-brand text-[#1b1420] lp-s-sm font-semibold" style={{ scale: press }}>Cut it</m.span>
      </m.div>
      <Plan q={q} />
      {/* the lock, the money sliding into it behind its face */}
      <m.div className="absolute left-[calc(var(--s)*205)] top-[calc(var(--s)*170)] w-[calc(var(--s)*150)] h-[calc(var(--s)*176)]" style={{ opacity: lIn, y: lY, zIndex: 2 }}>
        <m.span className="lp-scene-shackle" style={{ y: shackle }} />
        <m.span className="lp-scene-body" style={{ scale: thud }}><span className="lp-scene-hole" /></m.span>
        <m.span className="absolute left-1/2 -translate-x-1/2 top-full mt-[calc(var(--s)*14)] whitespace-nowrap lp-s-sm font-semibold text-ink-2" style={{ opacity: held }}>Held until you both tick</m.span>
      </m.div>
      <m.span className="absolute left-0 top-0 inline-flex items-center h-[calc(var(--s)*40)] px-[calc(var(--s)*16)] rounded-full bg-ink text-paper font-display font-[800] lp-s-md" style={{ x: cX, y: cY, scale: cS, opacity: cIn, zIndex: 1 }}>£6,500</m.span>
      <m.div className="lp-scene-card absolute left-0 top-[calc(var(--s)*392)] inline-flex items-center gap-[calc(var(--s)*12)] h-[calc(var(--s)*64)] pl-[calc(var(--s)*12)] pr-[calc(var(--s)*20)]" style={{ opacity: dIn, x: dX, zIndex: 2 }}>
        <span className="grid place-items-center size-[calc(var(--s)*40)] rounded-[calc(var(--s)*12)] bg-d-sc text-white lp-s-xs font-bold">PDF</span>
        <span className="grid"><span className="lp-s-sm font-semibold text-ink">audit-report.pdf</span><span className="lp-s-xs font-semibold text-ink-3">Delivered by Halide Audits</span></span>
      </m.div>
      {(["You ticked", "They ticked"] as const).map((w, k) => (
        <m.span key={w} className={`absolute top-[calc(var(--s)*226)] ${k ? "right-0" : "left-0"} inline-flex items-center gap-[calc(var(--s)*10)] h-[calc(var(--s)*56)] px-[calc(var(--s)*16)] rounded-[calc(var(--s)*18)] bg-verified-room text-verified-deep lp-s-sm font-semibold`} style={{ scale: k ? t2 : t1, zIndex: 3 }}>
          <span className="grid place-items-center size-[calc(var(--s)*28)] rounded-full bg-verified text-white">{TICK}</span>{w}
        </m.span>
      ))}
      <m.span className="lp-scene-card absolute right-0 top-[calc(var(--s)*392)] inline-flex items-center gap-[calc(var(--s)*12)] h-[calc(var(--s)*64)] pl-[calc(var(--s)*10)] pr-[calc(var(--s)*20)] rounded-full" style={{ opacity: aIn, y: aY, zIndex: 2 }}>
        <span className="grid place-items-center size-[calc(var(--s)*44)] rounded-full bg-d-sc text-white font-display font-[800] lp-s-md">H</span>
        <span className="grid"><span className="lp-s-sm font-semibold text-ink">Halide Audits</span><m.span className="lp-s-xs font-semibold text-verified-deep" style={{ opacity: paid }}>Paid £6,500</m.span></span>
      </m.span>
      <m.div className="lp-scene-card absolute left-0 top-[calc(var(--s)*476)] w-[calc(var(--s)*560)] h-[calc(var(--s)*80)] grid content-center gap-[calc(var(--s)*4)] px-[calc(var(--s)*22)]" style={{ opacity: rIn, y: rY, zIndex: 3 }}>
        <span className="lp-s-xs font-semibold text-ink-3">On Halide Audits&apos; record</span>
        <span className="lp-s-md font-semibold text-ink">Audit the token contract · confirmed by Dev Co</span>
        <m.span className="absolute right-[calc(var(--s)*18)] top-1/2 -mt-[calc(var(--s)*20)] grid place-items-center size-[calc(var(--s)*40)] rounded-full bg-verified text-white" style={{ scale: stamp }}>{TICK}</m.span>
      </m.div>
    </div>
  );
}

/** A still of the scene at one point of the story, for reduced motion. */
function Still({ at }: { at: number }) {
  const q = useMotionValue(at);
  return <Scene q={q} />;
}

export function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const still = !!useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const q = useSpring(scrollYProgress, { stiffness: 110, damping: 26, mass: 0.35 });
  const [step, setStep] = useState(0);
  useMotionValueEvent(q, "change", (v) => setStep(stepAt(v)));
  const fill = useTransform(q, [0, 1], [0, 1]);
  const tiltY = useTransform(q, [0, 1], [-9, 9]);
  const tiltX = useTransform(q, [0, 0.5, 1], [7, -2, 7]);
  if (still) return (
    <section ref={ref} id="how" aria-labelledby="lp-how-h" className="grid gap-[calc(var(--u)*48)]">
      <div className="grid gap-[calc(var(--u)*20)] justify-items-start">
        <Eyebrow>How it works</Eyebrow>
        <Fill id="lp-how-h" lines={["From one sentence to paid."]} className="lp-display lp-d2 max-w-[16ch]" />
        <Modular />
      </div>
      <ol className="grid md:grid-cols-2 gap-[calc(var(--u)*40)]">
        {STEPS.map((s, i) => (
          <li key={s.title} className="grid gap-[calc(var(--u)*16)] content-start">
            <span className="flex items-baseline gap-[calc(var(--u)*14)]"><b className="lp-sm font-display font-[800] text-brand">0{i + 1}</b><span className="text-[max(17px,calc(var(--u)*24))] font-semibold text-ink">{s.title}</span></span>
            <Still at={[0.19, 0.4, 0.47, 0.62, 0.68, 0.9, 0.98][i]!} />
          </li>
        ))}
      </ol>
    </section>
  );
  return (
    <section ref={ref} id="how" aria-labelledby="lp-how-h" className="relative h-[760vh]">
      <div className="lp-fit sticky top-0 h-[100svh] grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] content-center gap-[calc(var(--u)*28)] lg:gap-[calc(var(--u)*72)] items-center pt-[72px] pb-[calc(var(--u)*24)]">
        <div className="grid gap-[calc(var(--u)*28)] lg:gap-[calc(var(--u)*40)]">
          <div className="grid gap-[calc(var(--u)*16)] justify-items-start">
            <Eyebrow>How it works</Eyebrow>
            <Fill kind="brighten" id="lp-how-h" lines={["From one sentence to paid."]} className="lp-display lp-d2 max-w-[16ch]" />
            <Modular />
          </div>
          {/* the steps: on a wide window all four on a rail, the one being told lit; on a narrow one only that one */}
          <ol className="relative hidden lg:grid gap-[calc(var(--u)*4)] pl-[calc(var(--u)*28)]">
            <span aria-hidden className="absolute left-0 top-[calc(var(--u)*10)] bottom-[calc(var(--u)*10)] w-[max(2px,calc(var(--u)*3))] rounded-full bg-line" />
            <m.span aria-hidden className="absolute left-0 top-[calc(var(--u)*10)] bottom-[calc(var(--u)*10)] w-[max(2px,calc(var(--u)*3))] rounded-full bg-brand origin-top" style={{ scaleY: fill }} />
            {STEPS.map((s, i) => (
              <li key={s.title} className={`lp-step grid gap-[calc(var(--u)*5)] rounded-[calc(var(--u)*20)] px-[calc(var(--u)*22)] py-[calc(var(--u)*9)] ${step === i ? "lp-step-on" : ""}`}>
                <span className="flex items-baseline gap-[calc(var(--u)*14)]"><b className="lp-step-n lp-sm font-display font-[800] tabular-nums">0{i + 1}</b><span className="text-[max(16px,calc(var(--u)*21))] font-semibold tracking-[-0.01em] text-ink">{s.title}</span></span>
              </li>
            ))}
          </ol>
          <div className="grid lg:hidden">
            {STEPS.map((s, i) => (
              <m.div key={s.title} aria-hidden={i !== step || undefined} className="[grid-area:1/1] grid gap-[6px]" initial={false} animate={{ opacity: i === step ? 1 : 0, y: i === step ? 0 : i < step ? -14 : 14 }} transition={{ duration: 0.45, ease: EASE }}>
                <span className="flex items-baseline gap-3"><b className="lp-sm font-display font-[800] text-brand">0{i + 1}</b><span className="text-[18px] font-semibold text-ink">{s.title}</span></span>
              </m.div>
            ))}
          </div>
        </div>
        <div className="grid place-items-center [perspective:calc(var(--u)*1800)]">
          <m.div className="[transform-style:preserve-3d]" style={{ rotateY: tiltY, rotateX: tiltX }}><Scene q={q} /></m.div>
        </div>
      </div>
    </section>
  );
}
