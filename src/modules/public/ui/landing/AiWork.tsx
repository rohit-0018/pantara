"use client";
// What Pantara AI makes itself (client 2026-12-01; the user 2026-12-03: "more than 5 cards, cause there are lots, and we need to be able
// to drag and see others"; then "the client liked the animation we had when there were just a few cards ... add it back"): every line of
// work it makes, a card each with a small screen of it as the product would show it, as a hand of cards. The hand is stacked when the band
// comes in and fans out across it in 3D as the page scrolls; each card further out, lower and turned the further it is from the middle.
// Under the pointer a card rises, turns level and grows a little while the cards either side lean away. There are more cards than a hand
// holds, so the middle of the hand is dragged sideways with a mouse or a finger, thrown and settled on a card; the arrows, the keys and a
// tap on a card move it too, and a counter says where you are. Cards far from the middle sit further out, smaller, and fade. Everything
// moves on motion values, no state a frame. With reduced motion the hand stands fanned.
// Under the deck, everything done here as a flywheel (the user, 2026-12-03: "it should be like 30, a flywheel, it can raise capital and do
// all, so we need a card for all of it ... we also have coming soon, need to show that as well"): what Pantara AI makes, what the market
// does and what is coming, each a turn of the wheel with its count, the wheel turning by itself until a reader picks one; every card of the
// three is in the markup for a crawler, the ones not picked hidden. Then what is only on Pantara, beside what it is elsewhere ("highlight
// uniqueness of what we have vs others"). The lists are ./offer, read from the code.
import { Fragment, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { animate, m, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { Cta, Fill } from "./Bits";
import { AI_MAKES, MARKET_FIELDS, COMING_SOON, type Work } from "./offer";
import "./landing-c.css";

type Kind = "site" | "app" | "brand" | "pic" | "code" | "doc" | "word" | "sheet" | "deck" | "seo" | "geo" | "bars" | "research" | "plan";
type Card = { title: string; line: string; bg: string; ink: string; draw: Kind };
const CARDS: Card[] = [
  { title: "Websites", line: "Designed, written and put live.", bg: "var(--color-d-fe)", ink: "#ffffff", draw: "site" },
  { title: "App previews", line: "Clickable screens to hand a developer.", bg: "var(--color-d-in)", ink: "#ffffff", draw: "app" },
  { title: "Logos and brand guides", line: "A mark in several directions, its colours and type.", bg: "var(--color-d-tk)", ink: "#1b1420", draw: "brand" },
  { title: "Pictures", line: "Posters, flyers, banners and illustrations.", bg: "var(--color-d-pr)", ink: "#ffffff", draw: "pic" },
  { title: "Code and smart contracts", line: "Written and tested in a sandbox.", bg: "var(--color-brand-deep)", ink: "#ffffff", draw: "code" },
  { title: "Terms and policies", line: "Terms, privacy and the papers a company needs.", bg: "var(--color-surface)", ink: "var(--color-ink)", draw: "doc" },
  { title: "Contracts", line: "Agreements as Word files, ready to sign.", bg: "var(--color-d-le)", ink: "#ffffff", draw: "word" },
  { title: "Spreadsheets", line: "Models and budgets as Excel files.", bg: "var(--color-d-gr)", ink: "#1b1420", draw: "sheet" },
  { title: "Pitch decks", line: "The story of a raise, slide by slide.", bg: "var(--color-brand)", ink: "#1b1420", draw: "deck" },
  { title: "SEO", line: "Where you rank, and what to fix first.", bg: "var(--color-verified)", ink: "#0d2417", draw: "seo" },
  { title: "GEO", line: "How AI assistants answer about you.", bg: "var(--house-accent)", ink: "#241447", draw: "geo" },
  { title: "Business analytics", line: "Spend by field, and prices against typical.", bg: "var(--color-d-sc)", ink: "#ffffff", draw: "bars" },
  { title: "Research", line: "Answers from the web, with their sources.", bg: "var(--color-d-cm)", ink: "#ffffff", draw: "research" },
  { title: "Job plans", line: "One sentence cut into priced jobs.", bg: "var(--color-d-rs)", ink: "#ffffff", draw: "plan" },
];

// The card's picture (the user, 2026-12-01: "use proper images, the images are bad"): a small screen of the thing Pantara AI makes, drawn
// as the product would show it, with real words, and the house's own photographs (public/card-bg, credited there) where a picture belongs.
// Pictures only: hidden from a screen reader, which has the card's title and line.
const PHOTO = (name: string) => `/card-bg/${name}-sm.jpg`;
const t = (n: number) => `calc(var(--u) * ${n})`; // a size in the page's scale, for the few drawn sizes that are not classes
const pill = "lp-shot-xs px-[calc(var(--u)*6)] py-[calc(var(--u)*2)] rounded-full";

function Photo({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`relative block overflow-hidden ${className}`}><Image src={PHOTO(name)} alt="" fill draggable={false} sizes="(min-width: 768px) 220px, 200px" className="object-cover" /></span>;
}

/** A file's title bar, as an office app draws it: its letter on the app's colour and the file's name. */
function FileBar({ letter, tone, name }: { letter: string; tone: string; name: string }) {
  return (
    <span className="flex items-center gap-[calc(var(--u)*6)] h-[calc(var(--u)*22)] px-[calc(var(--u)*8)] text-[#ffffff]" style={{ background: tone }}>
      <span className="grid place-items-center size-[calc(var(--u)*13)] rounded-[calc(var(--u)*3)] bg-[#ffffff] font-display font-[800]" style={{ color: tone, fontSize: t(8) }}>{letter}</span>
      <span className="lp-shot-xs font-semibold">{name}</span>
    </span>
  );
}

function Shot({ kind }: { kind: Kind }) {
  if (kind === "site") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)] bg-surface text-ink">
      <span className="flex items-center gap-[calc(var(--u)*4)] h-[calc(var(--u)*20)] px-[calc(var(--u)*8)] bg-sunk">
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="size-[calc(var(--u)*5)] rounded-full" style={{ background: c }} />)}
        <span className="lp-shot-xs ml-[calc(var(--u)*6)] px-[calc(var(--u)*8)] rounded-full bg-surface text-ink-3">halide.studio</span>
      </span>
      <span className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-[calc(var(--u)*8)] p-[calc(var(--u)*10)]">
        <span className="grid content-center gap-[calc(var(--u)*6)]">
          <span className="font-display font-[800] leading-[0.98] tracking-[-0.03em]" style={{ fontSize: t(14) }}>Audits that ship on time.</span>
          <span className="lp-shot-xs text-ink-3">Security reviews for teams that move fast.</span>
          <span className="lp-shot-xs justify-self-start px-[calc(var(--u)*8)] py-[calc(var(--u)*3)] rounded-full bg-brand text-[#1b1420] font-semibold">Book an audit</span>
        </span>
        <Photo name="metropolis" className="rounded-[calc(var(--u)*8)]" />
      </span>
    </span>
  );
  if (kind === "app") return (
    <span className="grid grid-cols-2 gap-[calc(var(--u)*10)] h-full px-[calc(var(--u)*8)]">
      <span className="lp-phone grid grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*6)] bg-surface text-ink">
        <span className="lp-shot-xs text-ink-3">Fri 12 Dec</span>
        <span className="font-display font-[800] leading-none tracking-[-0.03em]" style={{ fontSize: t(12) }}>Book a table</span>
        <span className="grid grid-cols-2 content-start gap-[calc(var(--u)*4)]">
          {["18:00", "18:30", "19:00", "19:30", "20:00", "20:30"].map((h, k) => <span key={h} className={`lp-shot-xs text-center py-[calc(var(--u)*3)] rounded-[calc(var(--u)*5)] ${k === 2 ? "bg-d-in text-[#ffffff] font-semibold" : "bg-sunk"}`}>{h}</span>)}
        </span>
        <span className="lp-shot-xs text-center py-[calc(var(--u)*4)] rounded-full bg-ink text-paper font-semibold">Next</span>
      </span>
      <span className="lp-phone grid grid-rows-[minmax(0,1fr)_auto_auto] gap-[calc(var(--u)*6)] bg-surface text-ink">
        <Photo name="atrium" className="rounded-[calc(var(--u)*8)]" />
        <span className="grid"><span className="lp-shot-xs font-semibold">Table for 2, 19:00</span><span className="lp-shot-xs text-ink-3">Corner by the window</span></span>
        <span className="lp-shot-xs text-center py-[calc(var(--u)*4)] rounded-full bg-d-in text-[#ffffff] font-semibold">Confirm</span>
      </span>
    </span>
  );
  if (kind === "brand") return (
    <span className="lp-shot grid grid-rows-[minmax(0,1fr)_auto_auto] gap-[calc(var(--u)*8)] bg-surface text-ink p-[calc(var(--u)*10)]">
      <span className="grid grid-cols-3 gap-[calc(var(--u)*6)] min-h-0">
        {[["#1b1420", "#f0a020"], ["#f0a020", "#1b1420"], ["#fbf9f7", "#1b1420"]].map(([bg, fg], k) => (
          <span key={k} className="relative grid place-items-center rounded-[calc(var(--u)*8)] shadow-[inset_0_0_0_1px_rgb(22_12_39/.08)]" style={{ background: bg }}>
            <span className="relative size-[calc(var(--u)*40)]">
              <span className="absolute left-0 top-0 size-[58%] rounded-[30%]" style={{ background: fg }} />
              <span className="absolute right-0 bottom-0 size-[58%] rounded-full" style={{ background: fg, opacity: k === 2 ? 0.5 : 0.7 }} />
            </span>
          </span>
        ))}
      </span>
      <span className="grid grid-cols-4 gap-[calc(var(--u)*4)]">
        {[["#1b1420", "Roast"], ["#f0a020", "Crema"], ["#c2573a", "Brick"], ["#efe6da", "Oat"]].map(([c, n]) => (
          <span key={n} className="grid gap-[calc(var(--u)*2)]"><span className="h-[calc(var(--u)*14)] rounded-[calc(var(--u)*4)] shadow-[inset_0_0_0_1px_rgb(22_12_39/.08)]" style={{ background: c }} /><span className="lp-shot-xs text-ink-3">{n}</span></span>
        ))}
      </span>
      <span className="flex items-end justify-between border-t border-line pt-[calc(var(--u)*6)]">
        <span className="font-display font-[800] leading-none tracking-[-0.04em]" style={{ fontSize: t(20) }}>Aa</span>
        <span className="grid text-right"><span className="lp-shot-xs font-semibold">Ember Roasters</span><span className="lp-shot-xs text-ink-3">Display and Inter</span></span>
      </span>
    </span>
  );
  if (kind === "pic") return (
    <span className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] grid-rows-2 gap-[calc(var(--u)*6)] h-full">
      <span className="relative row-span-2 grid"><Photo name="coast" className="h-full rounded-[calc(var(--u)*10)]" />
        <span className="lp-shot-xs absolute left-[calc(var(--u)*6)] bottom-[calc(var(--u)*6)] px-[calc(var(--u)*7)] py-[calc(var(--u)*2)] rounded-full bg-surface/90 text-ink font-semibold">4 versions</span></span>
      <Photo name="fjord" className="rounded-[calc(var(--u)*10)]" />
      <Photo name="skyline" className="rounded-[calc(var(--u)*10)]" />
    </span>
  );
  if (kind === "code") {
    const K = "text-[#ff8a70]", F = "text-[#5fe0a1]", S = "text-[#e0b843]";
    const lines: React.ReactNode[] = [
      <><span className={K}>contract</span> <span className={F}>Escrow</span> {"{"}</>,
      <>&nbsp;&nbsp;<span className={K}>function</span> <span className={F}>release</span>() {"{"}</>,
      <>&nbsp;&nbsp;&nbsp;&nbsp;<span className={K}>require</span>(bothTicked, <span className={S}>&quot;not yet&quot;</span>);</>,
      <>&nbsp;&nbsp;&nbsp;&nbsp;maker.<span className={F}>transfer</span>(held);</>,
      <>&nbsp;&nbsp;{"}"}</>,
      <>{"}"}</>,
    ];
    return (
      <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] bg-[#221534] text-[#c6bdd6]">
        <span className="flex items-center h-[calc(var(--u)*20)] px-[calc(var(--u)*10)] border-b border-white/10"><span className="lp-shot-xs text-[#fdfbff]">Escrow.sol</span></span>
        <span className="grid content-center gap-[calc(var(--u)*3)] px-[calc(var(--u)*10)] py-[calc(var(--u)*8)] lp-shot-code min-h-0 overflow-hidden">
          {lines.map((l, k) => <span key={k} className="flex gap-[calc(var(--u)*8)] whitespace-nowrap"><span className="w-[calc(var(--u)*8)] text-right text-[#877b9e]">{k + 1}</span><span>{l}</span></span>)}
        </span>
        <span className="flex items-center h-[calc(var(--u)*22)] px-[calc(var(--u)*10)] bg-[#12b76a]/15 lp-shot-xs text-[#5fe0a1] font-semibold">6 tests passed</span>
      </span>
    );
  }
  if (kind === "doc") return (
    <span className="lp-shot relative grid content-start gap-[calc(var(--u)*6)] bg-paper text-ink p-[calc(var(--u)*14)]">
      <span className="font-display font-[800] tracking-[-0.02em]" style={{ fontSize: t(13) }}>Terms of service</span>
      <span className="lp-shot-xs text-ink-3">Halide Audits · updated 1 December 2026</span>
      {[["1. Who we are", [92, 70]], ["2. Paying for work", [88, 80, 46]], ["3. Your data", [84, 60]]].map(([h, ws]) => (
        <span key={h as string} className="grid gap-[calc(var(--u)*3)] mt-[calc(var(--u)*2)]">
          <span className="lp-shot-xs font-semibold">{h as string}</span>
          {(ws as number[]).map((w, k) => <span key={k} className="h-[calc(var(--u)*3)] rounded-full bg-ink/15" style={{ width: `${w}%` }} />)}
        </span>
      ))}
      <span className="absolute right-[calc(var(--u)*12)] bottom-[calc(var(--u)*12)] grid place-items-center size-[calc(var(--u)*34)] rounded-full bg-brand text-[#1b1420] font-display font-[800] rotate-[-12deg]" style={{ fontSize: t(7) }}>SIGNED</span>
    </span>
  );
  if (kind === "word") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)] bg-paper text-ink">
      <FileBar letter="W" tone="#2b579a" name="Services agreement.docx" />
      <span className="grid content-start gap-[calc(var(--u)*6)] p-[calc(var(--u)*12)]">
        <span className="font-display font-[800] tracking-[-0.02em] text-center" style={{ fontSize: t(12) }}>Services agreement</span>
        <span className="lp-shot-xs text-ink-3 text-center">between Ember Roasters and Halide Audits</span>
        {[[94, 88, 60], [90, 72]].map((ws, k) => (
          <span key={k} className="grid gap-[calc(var(--u)*3)]">{ws.map((w, j) => <span key={j} className="h-[calc(var(--u)*3)] rounded-full bg-ink/15" style={{ width: `${w}%` }} />)}</span>
        ))}
        <span className="grid grid-cols-2 gap-[calc(var(--u)*10)] mt-[calc(var(--u)*6)]">
          {["Ember Roasters", "Halide Audits"].map((n, k) => (
            <span key={n} className="grid gap-[calc(var(--u)*2)]">
              <span className="font-display italic text-d-le h-[calc(var(--u)*12)] leading-none" style={{ fontSize: t(11) }}>{k ? "K. Osei" : "M. Reyes"}</span>
              <span className="border-t border-ink/40" />
              <span className="lp-shot-xs text-ink-3">{n}</span>
            </span>
          ))}
        </span>
      </span>
    </span>
  );
  if (kind === "sheet") {
    const rows: [string, string, string, string][] = [["", "2026", "2027", "2028"], ["Revenue", "£120k", "£310k", "£640k"], ["Costs", "£95k", "£180k", "£290k"], ["Margin", "£25k", "£130k", "£350k"], ["Hires", "2", "5", "9"], ["Cash", "£60k", "£150k", "£420k"], ["Runway", "7 mo", "11 mo", "18 mo"], ["Raise", "£400k", "", ""]];
    return (
      <span className="lp-shot grid grid-rows-[auto_auto_minmax(0,1fr)_auto] bg-surface text-ink">
        <FileBar letter="X" tone="#1d6f42" name="Model.xlsx" />
        <span className="flex items-center gap-[calc(var(--u)*6)] h-[calc(var(--u)*18)] px-[calc(var(--u)*8)] border-b border-line lp-shot-xs"><i className="not-italic text-ink-3">fx</i><span className="lp-shot-code">=C2-C3</span></span>
        <span className="grid grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))] content-start">
          {rows.map((r, k) => r.map((c, j) => (
            <span key={`${k}${j}`} className={`lp-shot-xs h-[calc(var(--u)*20)] flex items-center px-[calc(var(--u)*5)] border-b border-r border-line ${k === 0 ? "bg-sunk font-semibold text-ink-2" : ""} ${j > 0 ? "justify-end tabular-nums" : "font-semibold"} ${k === 3 && j === 2 ? "shadow-[inset_0_0_0_1.5px_#1d6f42] bg-[#1d6f42]/10" : ""}`}>{c}</span>
          )))}
        </span>
        <span className="flex gap-[calc(var(--u)*2)] px-[calc(var(--u)*6)] bg-sunk border-t border-line">
          {["Model", "Budget", "Hires"].map((n, k) => <span key={n} className={`lp-shot-xs px-[calc(var(--u)*8)] py-[calc(var(--u)*3)] ${k ? "text-ink-3" : "bg-surface font-semibold text-[#1d6f42]"}`}>{n}</span>)}
        </span>
      </span>
    );
  }
  if (kind === "deck") return (
    <span className="grid grid-rows-[minmax(0,1fr)_auto] gap-[calc(var(--u)*6)] h-full">
      <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)] gap-[calc(var(--u)*6)] bg-brand-deep text-[#fdfbff] p-[calc(var(--u)*12)]">
        <span className="grid gap-[calc(var(--u)*2)]">
          <span className="lp-shot-xs text-[#c6bdd6]">Seed round · 2027</span>
          <span className="font-display font-[800] tracking-[-0.04em] leading-none" style={{ fontSize: t(22) }}>£400k</span>
        </span>
        <span className="flex items-end gap-[calc(var(--u)*5)] min-h-0">
          {[["Q1", 30], ["Q2", 48], ["Q3", 66], ["Q4", 100]].map(([q, hgt], k) => (
            <span key={q} className="flex-1 flex flex-col justify-end gap-[calc(var(--u)*3)] h-full">
              <span className="rounded-t-[calc(var(--u)*3)]" style={{ height: `${hgt}%`, background: k === 3 ? "var(--color-brand)" : "rgb(253 251 255 / .22)" }} />
              <span className="lp-shot-xs text-center text-[#877b9e]">{q}</span>
            </span>
          ))}
        </span>
      </span>
      <span className="grid grid-cols-3 gap-[calc(var(--u)*5)]">
        {[0, 1, 2].map((k) => <span key={k} className={`h-[calc(var(--u)*26)] rounded-[calc(var(--u)*5)] bg-brand-deep ${k === 1 ? "ring-2 ring-[#fdfbff]" : "opacity-70"}`} />)}
      </span>
    </span>
  );
  if (kind === "seo") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*6)] bg-surface text-ink p-[calc(var(--u)*12)]">
      <span className="flex items-end justify-between">
        <span className="grid"><span className="lp-shot-xs text-ink-3">Visits this month</span><span className="font-display font-[800] tracking-[-0.03em] leading-none" style={{ fontSize: t(18) }}>12,480</span></span>
        <span className={`${pill} bg-verified-room text-verified-deep font-semibold`}>+38%</span>
      </span>
      <svg viewBox="0 0 120 40" preserveAspectRatio="none" className="w-full h-full">
        <path d="M0 38 L14 32 L28 34 L42 24 L56 27 L70 17 L84 19 L98 8 L120 3 L120 40 L0 40 Z" fill="var(--color-verified)" fillOpacity="0.14" />
        <path d="M0 38 L14 32 L28 34 L42 24 L56 27 L70 17 L84 19 L98 8 L120 3" fill="none" stroke="var(--color-verified)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <span className="grid">
        {[["token audit uk", "1", "+3"], ["smart contract review", "3", "+5"], ["solidity auditor", "4", "+2"], ["defi security firm", "7", "+9"]].map(([q, at, up]) => (
          <span key={q} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-[calc(var(--u)*8)] py-[calc(var(--u)*3)] border-t border-line">
            <span className="lp-shot-xs truncate">{q}</span>
            <span className="lp-shot-xs font-semibold tabular-nums">#{at}</span>
            <span className="lp-shot-xs text-verified-deep font-semibold tabular-nums w-[calc(var(--u)*16)] text-right">{up}</span>
          </span>
        ))}
      </span>
    </span>
  );
  if (kind === "geo") return (
    <span className="lp-shot grid grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*8)] bg-surface text-ink p-[calc(var(--u)*12)]">
      <span className="flex gap-[calc(var(--u)*4)]">
        {["ChatGPT", "Claude", "Perplexity"].map((n, k) => <span key={n} className={`${pill} font-semibold ${k === 1 ? "bg-ink text-paper" : "bg-sunk text-ink-2"}`}>{n}</span>)}
      </span>
      <span className="justify-self-end max-w-[85%] lp-shot-xs px-[calc(var(--u)*8)] py-[calc(var(--u)*5)] rounded-[calc(var(--u)*8)] bg-sunk">Who audits token contracts in the UK?</span>
      <span className="grid content-center gap-[calc(var(--u)*5)]">
        <span className="lp-shot-xs leading-[1.5]">Firms often named are <b className="px-[calc(var(--u)*3)] rounded-[calc(var(--u)*3)] bg-[#b9a5f3]/45 font-semibold">Halide Audits</b><sup className="text-[#5b40a8] font-semibold">1</sup>, known for fixed price reviews, and two larger houses<sup className="text-ink-3">2</sup>.</span>
        <span className="flex flex-wrap gap-[calc(var(--u)*4)]">
          <span className={`${pill} bg-[#f4f0fd] text-[#5b40a8] font-semibold`}>1 halide.studio</span>
          <span className={`${pill} bg-sunk text-ink-3`}>2 auditreport.io</span>
        </span>
      </span>
      <span className="grid gap-[calc(var(--u)*5)] border-t border-line pt-[calc(var(--u)*7)]">
        {[["Share of answers", 64], ["Named first", 41]].map(([n, v]) => (
          <span key={n as string} className="grid grid-cols-[calc(var(--u)*62)_minmax(0,1fr)_auto] items-center gap-[calc(var(--u)*6)]">
            <span className="lp-shot-xs text-ink-2">{n}</span>
            <span className="h-[calc(var(--u)*6)] rounded-full bg-sunk overflow-hidden"><span className="block h-full rounded-full bg-[#7b5fd6]" style={{ width: `${v}%` }} /></span>
            <span className="lp-shot-xs font-semibold tabular-nums">{v}%</span>
          </span>
        ))}
        <span className="flex items-center justify-between"><span className="lp-shot-xs text-ink-3">Cited in</span><span className="lp-shot-xs font-semibold">3 of 3 assistants</span></span>
      </span>
    </span>
  );
  if (kind === "bars") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*8)] bg-surface text-ink p-[calc(var(--u)*12)]">
      <span className="flex items-end justify-between">
        <span className="grid"><span className="lp-shot-xs text-ink-3">Spend by field · Q4</span><span className="font-display font-[800] tracking-[-0.03em] leading-none" style={{ fontSize: t(18) }}>£48,200</span></span>
        <span className={`${pill} bg-d-sc-room text-d-sc-deep font-semibold`}>4 fields</span>
      </span>
      <span className="grid content-center gap-[calc(var(--u)*6)]">
        {[["Security", 92, "£18.4k"], ["Front end", 64, "£12.9k"], ["Legal", 40, "£8.1k"], ["Design", 30, "£6.0k"]].map(([f, w, v], k) => (
          <span key={f as string} className="grid grid-cols-[calc(var(--u)*44)_minmax(0,1fr)_auto] items-center gap-[calc(var(--u)*6)]">
            <span className="lp-shot-xs text-ink-2">{f}</span>
            <span className="h-[calc(var(--u)*9)] rounded-r-[calc(var(--u)*3)]" style={{ width: `${w}%`, background: k ? "var(--color-d-sc-room)" : "var(--color-d-sc)" }} />
            <span className="lp-shot-xs font-semibold tabular-nums">{v}</span>
          </span>
        ))}
      </span>
      <span className="flex items-center justify-between border-t border-line pt-[calc(var(--u)*6)]"><span className="lp-shot-xs text-ink-3">Prices against typical</span><span className={`${pill} bg-verified-room text-verified-deep font-semibold`}>12% under</span></span>
    </span>
  );
  if (kind === "research") return (
    <span className="lp-shot grid grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*7)] bg-surface text-ink p-[calc(var(--u)*12)]">
      <span className="font-display font-[800] leading-[1.05] tracking-[-0.02em]" style={{ fontSize: t(12) }}>How big is the UK coffee market?</span>
      <span className="lp-shot-xs leading-[1.5] text-ink-2">About <b className="text-ink">£5.8bn</b> a year, growing near 4% a year, led by shops outside London.<sup className="font-semibold text-ink">1 2</sup></span>
      <span className="grid grid-cols-3 content-center gap-[calc(var(--u)*5)]">
        {[["£5.8bn", "a year"], ["+4%", "each year"], ["31%", "outside London"]].map(([v, n]) => (
          <span key={n} className="grid gap-[calc(var(--u)*2)] p-[calc(var(--u)*6)] rounded-[calc(var(--u)*7)] shadow-[inset_0_0_0_1px_var(--color-line)]">
            <span className="font-display font-[800] leading-none tracking-[-0.03em]" style={{ fontSize: t(13) }}>{v}</span>
            <span className="lp-shot-xs text-ink-3">{n}</span>
          </span>
        ))}
      </span>
      <span className="grid gap-[calc(var(--u)*5)]">
        {[["forest", "Coffee shop market report", "allegra.co.uk"], ["skyline", "Retail sales by region", "ons.gov.uk"], ["dune", "Where Leeds spends", "leeds.gov.uk"]].map(([p, h, s], k) => (
          <span key={s} className="grid grid-cols-[calc(var(--u)*30)_minmax(0,1fr)] items-center gap-[calc(var(--u)*7)] p-[calc(var(--u)*4)] rounded-[calc(var(--u)*7)] bg-sunk">
            <Photo name={p!} className="h-[calc(var(--u)*24)] rounded-[calc(var(--u)*5)]" />
            <span className="grid min-w-0"><span className="lp-shot-xs font-semibold truncate">{k + 1}. {h}</span><span className="lp-shot-xs text-ink-3">{s}</span></span>
          </span>
        ))}
      </span>
    </span>
  );
  return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*8)] bg-surface text-ink p-[calc(var(--u)*12)]">
      <span className="justify-self-end max-w-[90%] lp-shot-xs px-[calc(var(--u)*8)] py-[calc(var(--u)*5)] rounded-[calc(var(--u)*8)] bg-ink text-paper">Open our coffee shop in Leeds.</span>
      <span className="grid content-center gap-[calc(var(--u)*4)]">
        {[["Brand and logo", "Pantara AI", "var(--color-brand)"], ["Website", "Pantara AI", "var(--color-brand)"], ["Shop fit out", "£6,500", "var(--color-d-tk)"], ["Barista hire", "£900", "var(--color-d-in)"], ["Opening photos", "£450", "var(--color-d-pr)"]].map(([n, v, c]) => (
          <span key={n} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[calc(var(--u)*6)] pl-[calc(var(--u)*7)] pr-[calc(var(--u)*6)] py-[calc(var(--u)*4)] rounded-[calc(var(--u)*5)] bg-sunk" style={{ boxShadow: `inset calc(var(--u) * 3) 0 0 ${c}` }}>
            <span className="lp-shot-xs font-semibold truncate">{n}</span>
            <span className="lp-shot-xs text-ink-2 tabular-nums">{v}</span>
          </span>
        ))}
        <span className={`${pill} justify-self-start bg-ink text-paper font-semibold`}>+27 others</span>
      </span>
      <span className="flex items-end justify-between border-t border-line pt-[calc(var(--u)*6)]">
        <span className="grid"><span className="lp-shot-xs text-ink-3">32 jobs, priced</span><span className="font-display font-[800] tracking-[-0.03em] leading-none" style={{ fontSize: t(16) }}>£24,300</span></span>
        <span className={`${pill} bg-verified-room text-verified-deep font-semibold`}>Held until done</span>
      </span>
    </span>
  );
}

function Face({ c, i }: { c: Card; i: number }) {
  return (
    <article className="lp-deck-face" style={{ "--c": c.bg, color: c.ink } as React.CSSProperties}>
      <span className="lp-xs font-semibold tabular-nums">{String(i + 1).padStart(2, "0")}</span>
      <span aria-hidden className="grid min-h-0 py-[calc(var(--u)*14)]"><Shot kind={c.draw} /></span>
      <span className="grid gap-[calc(var(--u)*8)]">
        <h3 className="lp-d4 font-display font-[800]">{c.title}</h3>
        <span className="lp-sm">{c.line}</span>
      </span>
    </article>
  );
}

const SETTLE = { stiffness: 260, damping: 26, mass: 0.6 };
/** How many cards from the middle stay in sight; past it a card fades out. */
const SIDE = 3.6;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** One card of the hand, placed by its distance from the middle (k, in cards, the middle dragged) and by how far the hand is spread (p, 0
 *  stacked, 1 fanned): out to its side, lower on the curve, turned. Under the pointer it rises, turns level and grows while the cards either
 *  side lean away; its place in the hand stays where it was, so the pointer never loses it (house rule 2026-10-29). */
function FanCard({ c, i, at, p, hover, onHover, onPick }: { c: Card; i: number; at: MotionValue<number>; p: MotionValue<number>; hover: number | null; onHover: (i: number | null) => void; onPick: (i: number) => void }) {
  const on = hover === i;
  const push = useSpring(0, SETTLE), lift = useSpring(0, SETTLE), grow = useSpring(1, SETTLE), level = useSpring(0, SETTLE);
  useEffect(() => {
    const away = hover === null || hover === i ? 0 : Math.sign(i - hover) * (14 / Math.sqrt(Math.abs(i - hover)));
    push.set(away); lift.set(on ? -9 : 0); grow.set(on ? 1.05 : hover === null ? 1 : 0.97); level.set(on ? 1 : 0);
  }, [hover, i, on, push, lift, grow, level]);
  const k = useTransform(at, (v) => i - v);
  const turn = (kv: number, pv: number) => clamp(kv, -SIDE, SIDE) * (1.6 + 6.4 * pv);
  const x = useTransform(() => `${k.get() * (5 + 64 * p.get()) + push.get()}%`);
  const y = useTransform(() => { const kv = Math.min(Math.abs(k.get()), SIDE + 1); return `${(kv * kv * 2.4 + kv * 1.2) * p.get()}%`; });
  const rotateZ = useTransform(() => turn(k.get(), p.get()));
  const rotateY = useTransform(() => clamp(k.get(), -SIDE, SIDE) * -6 * p.get());
  const scale = useTransform(k, (v) => 1 - Math.max(0, Math.abs(v) - 2) * 0.06);
  const opacity = useTransform(k, (v) => clamp(SIDE + 0.4 - Math.abs(v), 0, 1));
  const zIndex = useTransform(() => (on ? 200 : 100 - Math.round(Math.abs(k.get()) * 10)));
  const rise = useTransform(lift, (v) => `${v}%`);
  const straight = useTransform(() => -turn(k.get(), p.get()) * level.get());
  return (
    <m.li className="lp-fan-card" data-on={on || undefined} style={{ x, y, rotateZ, rotateY, scale, opacity, zIndex, transformPerspective: 1800 }}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") onHover(i); }} onClick={() => onPick(i)}
      aria-roledescription="slide" aria-label={`${i + 1} of ${CARDS.length}: ${c.title}`}>
      <m.div className="h-full" style={{ y: rise, rotate: straight, scale: grow }}><Face c={c} i={i} /></m.div>
    </m.li>
  );
}

const ARROW = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="lp-deck-arrow size-[44%]"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
/** The card in the middle when the hand first spreads: a full hand from the first card on. */
const START = 3;

/** The hand: spread by the scroll, its middle dragged (the drag moves a number, not the hand, so the hand stays under the pointer), thrown
 *  and settled on a card; the arrows, the keys and a tap on a card move it too. */
function Deck({ still }: { still: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: box, offset: ["start end", "center center"] });
  const spread = useSpring(scrollYProgress, { stiffness: 70, damping: 20, mass: 0.6 });
  const open = useMotionValue(1);
  const [step, setStep] = useState(0); // a card's step in the hand, in pixels: a drag this far moves the middle one card
  const pull = useMotionValue(0); // the drag, in pixels: 0 is START in the middle
  const stepV = useMotionValue(1);
  const raw = useTransform(() => START - pull.get() / Math.max(1, stepV.get()));
  const at = useSpring(raw, { stiffness: 320, damping: 34, mass: 0.6 });
  const [on, setOn] = useState(START);
  const [hover, setHover] = useState<number | null>(null);
  const aim = useRef(START); // the card the hand is headed for: arrows pressed fast go on from there, not from where it is yet
  const dragged = useRef(0);
  useMotionValueEvent(raw, "change", (v) => setOn(clamp(Math.round(v), 0, CARDS.length - 1)));
  useEffect(() => {
    const measure = () => {
      const card = box.current?.querySelector<HTMLElement>(".lp-fan-card");
      if (!card) return;
      const s = card.offsetWidth * 0.69;
      const was = clamp(Math.round(raw.get()), 0, CARDS.length - 1);
      stepV.set(s); setStep(s); pull.set((START - was) * s); aim.current = was;
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [pull, raw, stepV]);
  const go = (i: number) => {
    aim.current = clamp(i, 0, CARDS.length - 1);
    animate(pull, (START - aim.current) * step, { type: "spring", stiffness: 260, damping: 32 });
  };
  const pick = (i: number) => { if (performance.now() - dragged.current > 250) go(i); }; // the click that ends a drag is not a pick
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(aim.current + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(aim.current - 1); }
  };
  return (
    <div className="grid gap-[calc(var(--u)*28)]">
      <m.div ref={box} role="region" aria-roledescription="carousel" aria-label="What Pantara AI makes, drag to see them all" tabIndex={0} onKeyDown={key}
        className="lp-fan" drag="x" _dragX={pull} dragConstraints={{ left: (START - CARDS.length + 1) * step, right: START * step }} dragElastic={0.14}
        dragTransition={{ power: 0.35, timeConstant: 260, modifyTarget: (to) => {
          if (!step) return to;
          aim.current = clamp(Math.round(START - to / step), 0, CARDS.length - 1);
          return Math.round(to / step) * step;
        } }}
        onDragStart={() => setHover(null)} onDragEnd={() => { dragged.current = performance.now(); }}>
        <ul className="lp-fan-list" onPointerLeave={() => setHover(null)}>
          {CARDS.map((c, i) => <FanCard key={c.title} c={c} i={i} at={at} p={still ? open : spread} hover={hover} onHover={setHover} onPick={pick} />)}
        </ul>
      </m.div>
      <div className="lp-deck-bar">
        <p className="grid gap-[calc(var(--u)*2)] min-w-0" aria-live="polite">
          <span className="lp-deck-count tabular-nums">{String(on + 1).padStart(2, "0")}<span className="text-ink-3"> / {CARDS.length}</span></span>
          <span className="lp-sm font-semibold text-ink-2 truncate">{CARDS[on]!.title}</span>
        </p>
        <p className="lp-deck-hint" aria-hidden><span className="lp-deck-hand">↔</span>Drag to see all {CARDS.length}</p>
        <div className="flex gap-[calc(var(--u)*10)]">
          <button type="button" className="lp-deck-btn" aria-label="Previous" disabled={on === 0} onClick={() => go(aim.current - 1)}><span className="lp-deck-btn-in rotate-180">{ARROW}</span></button>
          <button type="button" className="lp-deck-btn" aria-label="Next" disabled={on === CARDS.length - 1} onClick={() => go(aim.current + 1)}><span className="lp-deck-btn-in">{ARROW}</span></button>
        </div>
      </div>
    </div>
  );
}

type Turn = "ai" | "market" | "soon";
const TURNS: { id: Turn; label: string; tag: string; items: readonly Work[] }[] = [
  { id: "ai", label: "Pantara AI makes it", tag: "Pantara AI", items: AI_MAKES },
  { id: "market", label: "The market does it", tag: "Market", items: MARKET_FIELDS },
  { id: "soon", label: "Coming soon", tag: "Coming soon", items: COMING_SOON },
];
const TURN_MS = 5200; // how long the wheel rests on a turn before it moves on by itself

/** Everything done here as a wheel of three turns: the count and name of each, linked by arrows that come back round to the first, and
 *  its cards under it; the wheel turns by itself while it is in view, until a reader picks a turn. */
function Flywheel() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: "-20% 0px" });
  const still = !!useReducedMotion();
  const [on, setOn] = useState<Turn>("ai");
  const [held, setHeld] = useState(false); // a reader picked: the wheel stops turning by itself
  useEffect(() => {
    if (still || held || !seen) return;
    const t = setTimeout(() => setOn((v) => TURNS[(TURNS.findIndex((x) => x.id === v) + 1) % TURNS.length]!.id), TURN_MS);
    return () => clearTimeout(t);
  }, [on, still, held, seen]);
  const pick = (id: Turn) => { setHeld(true); setOn(id); };
  const total = TURNS.reduce((n, x) => n + x.items.length, 0);
  return (
    <div ref={ref} className="lp-wheel-wrap grid gap-[calc(var(--u)*36)]">
      <div className="grid gap-[calc(var(--u)*10)] justify-items-center text-center">
        <h3 className="lp-display lp-d3">{total} kinds of work, one place.</h3>
      </div>
      <div role="tablist" aria-label="Everything done on Pantara" className="lp-wheel" data-turning={!still && !held && seen ? "" : undefined}>
        {TURNS.map((x, i) => (
          <Fragment key={x.id}>
            <button type="button" role="tab" id={`lp-turn-${x.id}`} aria-selected={on === x.id} aria-controls={`lp-turns-${x.id}`} onClick={() => pick(x.id)} className="lp-wheel-tab" data-turn={x.id}>
              <span className="lp-wheel-n tabular-nums">{x.items.length}</span>
              <span className="lp-wheel-label">{x.label}</span>
              {on === x.id && !still && !held && <span aria-hidden key={on} className="lp-wheel-time" style={{ animationDuration: `${TURN_MS}ms` }} />}
            </button>
            {i < TURNS.length - 1 && <span aria-hidden className="lp-wheel-arrow">→</span>}
          </Fragment>
        ))}
        <span aria-hidden className="lp-wheel-back">↺</span>
      </div>
      {TURNS.map((x) => (
        <div key={x.id} id={`lp-turns-${x.id}`} role="tabpanel" aria-labelledby={`lp-turn-${x.id}`} hidden={on !== x.id} className="grid gap-[calc(var(--u)*16)]">
          <ul key={on === x.id ? `on-${x.id}` : x.id} className="lp-tiles" data-turn={x.id}>
            {x.items.map((w, i) => (
              <li key={w.title} className="lp-tile" style={{ "--i": i } as React.CSSProperties}>
                <span className="lp-tile-tag">{x.tag}</span>
                <b className="lp-tile-title">{w.title}</b>
                {x.id !== "market" && <span className="lp-tile-line">{w.line}</span>}
              </li>
            ))}
          </ul>
          {x.id === "market" && <p className="lp-sm text-ink-2 text-center">Done by people and companies, priced from settled work and paid when both sides tick it.</p>}
        </div>
      ))}
    </div>
  );
}

/** What is only on Pantara, beside what it is elsewhere. */
const VS: [string, string][] = [
  ["The money is held until both sides tick the work done.", "You pay up front and hope."],
  ["Pantara AI does what it can, people do the rest, in one place.", "One tool for the AI, another for the people."],
  ["A record nobody writes about themselves.", "Reviews anyone can write."],
  ["Prices from work that settled here.", "Quotes from nowhere."],
];

function OnlyHere() {
  return (
    <div className="lp-vs grid gap-[calc(var(--u)*16)]">
      <h3 className="lp-display lp-d3 text-center">Only on Pantara.</h3>
      <div role="table" aria-label="Pantara beside elsewhere" className="lp-vs-table">
        <div role="row" className="lp-vs-row lp-vs-head"><span role="columnheader">Pantara</span><span role="columnheader">Elsewhere</span></div>
        {VS.map(([ours, theirs], i) => (
          <div role="row" key={ours} className="lp-vs-row" style={{ "--i": i } as React.CSSProperties}>
            <span role="cell" className="lp-vs-ours"><span aria-hidden className="lp-vs-tick">✓</span>{ours}</span>
            <span role="cell" className="lp-vs-theirs">{theirs}</span>
          </div>
        ))}
      </div>
    </div>
  );
}


export function AiWork() {
  const still = !!useReducedMotion();
  return (
    <section id="ai" aria-labelledby="lp-ai-h" className="grid gap-[calc(var(--u)*56)]">
      <div className="grid gap-[calc(var(--u)*24)] justify-items-center text-center">
        <Fill kind="blur" id="lp-ai-h" lines={["It does part of", "the work itself."]} className="lp-display lp-d2" />
      </div>
      <Deck still={still} />
      <Flywheel />
      <OnlyHere />
      <div className="justify-self-center"><Cta href="/market" tone="ink">See what is open</Cta></div>
    </section>
  );
}
