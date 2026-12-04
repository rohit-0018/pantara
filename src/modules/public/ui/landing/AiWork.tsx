"use client";
// What Pantara AI makes itself (client 2026-12-01; the user 2026-12-03: "more than 5 cards, cause there are lots, and we need to be able
// to drag and see others"; then "the client liked the animation we had when there were just a few cards ... add it back"): every line of
// work it makes, a card each with a small screen of it as the product would show it, as a hand of cards. The hand is stacked when the band
// comes in and fans out across it in 3D as the page scrolls; each card further out, lower and turned the further it is from the middle.
// Under the pointer a card rises, turns level and grows a little while the cards either side lean away. There are more cards than a hand
// holds, so the middle of the hand is dragged sideways with a mouse or a finger, thrown and settled on a card; the arrows, the keys and a
// tap on a card move it too, and a counter says where you are. Cards far from the middle sit further out, smaller, and fade. Everything
// moves on motion values, no state a frame. With reduced motion the hand stands fanned.
// 2026-12-04 (Kirill: "look at the key things Claude does and add them here also"): the hand holds the everyday work as well, analysis,
// writing, emails, summaries, translation, contract review, specs, posts, replies, plans, debugging and automations, 26 cards in all; the
// flywheel of 29 kinds of work under it is gone ("unnecessary, the AI system can do a lot more than this"). Under the deck, what is only on
// Pantara, beside what it is elsewhere. Far from the middle a card is hidden outright, so a long hand paints no more than a short one.
import { Fragment, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { animate, m, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { Icon, type IconName } from "@/ui/icons";
import { Cta, Fill } from "./Bits";
import "./landing-c.css";

type Kind = "site" | "app" | "brand" | "pic" | "code" | "doc" | "word" | "sheet" | "deck" | "seo" | "geo" | "bars" | "research" | "plan"
  | "chart" | "edit" | "mail" | "summary" | "translate" | "review" | "spec" | "social" | "reply" | "bizplan" | "debug" | "flow";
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
  { title: "Data analysis", line: "A spreadsheet in, the charts and what they mean out.", bg: "var(--color-d-cp)", ink: "#1b1420", draw: "chart" },
  { title: "Writing and editing", line: "Pages, posts and letters, made clearer and shorter.", bg: "var(--color-d-ds)", ink: "#1b1420", draw: "edit" },
  { title: "Emails and outreach", line: "Each one written for the person reading it.", bg: "var(--color-d-pr)", ink: "#ffffff", draw: "mail" },
  { title: "Summaries", line: "A long PDF read for you, in five lines.", bg: "var(--house-accent)", ink: "#241447", draw: "summary" },
  { title: "Translation", line: "Your site, menu and labels in other languages.", bg: "var(--color-d-in)", ink: "#ffffff", draw: "translate" },
  { title: "Contract review", line: "The clauses that cost you, found and explained.", bg: "var(--color-d-le)", ink: "#ffffff", draw: "review" },
  { title: "Product specs", line: "What to build, screen by screen, for a developer.", bg: "var(--color-d-fe)", ink: "#ffffff", draw: "spec" },
  { title: "Social posts", line: "Weeks of posts, with their pictures, planned.", bg: "var(--color-d-rs)", ink: "#ffffff", draw: "social" },
  { title: "Customer replies", line: "Answers drafted in your voice, in minutes.", bg: "var(--color-verified)", ink: "#0d2417", draw: "reply" },
  { title: "Business plans", line: "The market, the team, the numbers and the ask.", bg: "var(--color-brand)", ink: "#1b1420", draw: "bizplan" },
  { title: "Debugging", line: "The bug found, fixed and covered by a test.", bg: "var(--color-brand-deep)", ink: "#ffffff", draw: "debug" },
  { title: "Automations", line: "Work that runs on its own when something happens.", bg: "var(--color-d-gr)", ink: "#1b1420", draw: "flow" },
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
  if (kind === "chart") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*8)] bg-surface text-ink p-[calc(var(--u)*12)]">
      <span className="flex items-start justify-between gap-[calc(var(--u)*6)]">
        <span className="grid"><span className="lp-shot-xs text-ink-3">Orders by day · sales.csv</span><span className="font-display font-[800] tracking-[-0.03em] leading-none" style={{ fontSize: t(16) }}>Saturday leads</span></span>
        <span className={`${pill} bg-sunk text-ink-2 font-semibold`}>4,812 rows</span>
      </span>
      <span className="flex items-end gap-[calc(var(--u)*5)] min-h-0">
        {([["M", 38], ["T", 44], ["W", 41], ["T", 52], ["F", 70], ["S", 100], ["S", 63]] as const).map(([d, h], k) => (
          <span key={k} className="flex-1 flex flex-col justify-end gap-[calc(var(--u)*3)] h-full">
            <span className="rounded-t-[calc(var(--u)*3)]" style={{ height: `${h}%`, background: k === 5 ? "var(--color-d-cp)" : "var(--color-d-cp-room)" }} />
            <span className="lp-shot-xs text-center text-ink-3">{d}</span>
          </span>
        ))}
      </span>
      <span className="lp-shot-xs leading-[1.45] text-ink-2 border-t border-line pt-[calc(var(--u)*6)]"><b className="text-ink">Saturday</b> brings 23% of orders. Open an hour earlier that day.</span>
    </span>
  );
  if (kind === "edit") {
    const cut = "text-ink-3 line-through";
    const put = "px-[calc(var(--u)*2)] rounded-[calc(var(--u)*2)] bg-verified-room text-verified-deep font-semibold";
    return (
      <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*8)] bg-paper text-ink p-[calc(var(--u)*14)]">
        <span className="flex items-center justify-between gap-[calc(var(--u)*6)]"><span className="lp-shot-xs font-semibold">About us · draft 3</span><span className={`${pill} bg-sunk text-ink-2 font-semibold`}>Clearer, shorter</span></span>
        <span className="grid content-center gap-[calc(var(--u)*8)] lp-shot-xs leading-[1.6]">
          <span>We <span className={cut}>are a company that has been helping</span> <span className={put}>have helped</span> small shops sell online since 2019.</span>
          <span>Every order <span className={cut}>is shipped out on the very same day</span> <span className={put}>ships the same day</span>, and every return is free.</span>
          <span className="text-ink-3">Ask us anything. We answer within the hour.</span>
        </span>
        <span className="flex items-center justify-between border-t border-line pt-[calc(var(--u)*6)]"><span className="lp-shot-xs text-ink-3">Reading time</span><span className="lp-shot-xs font-semibold">1 min, was 2</span></span>
      </span>
    );
  }
  if (kind === "mail") return (
    <span className="lp-shot grid grid-rows-[auto_auto_minmax(0,1fr)_auto] bg-surface text-ink">
      <span className="flex items-center justify-between h-[calc(var(--u)*22)] px-[calc(var(--u)*10)] bg-sunk"><span className="lp-shot-xs font-semibold">New message</span><span className="lp-shot-xs text-ink-3">1 of 40</span></span>
      <span className="grid">
        {[["To", "Maya Reed, Northwind Cafe"], ["Subject", "Your winter roast, ready Monday"]].map(([k, v]) => (
          <span key={k} className="grid grid-cols-[calc(var(--u)*44)_minmax(0,1fr)] px-[calc(var(--u)*10)] py-[calc(var(--u)*4)] border-b border-line"><span className="lp-shot-xs text-ink-3">{k}</span><span className="lp-shot-xs font-semibold truncate">{v}</span></span>
        ))}
      </span>
      <span className="grid content-start gap-[calc(var(--u)*5)] p-[calc(var(--u)*10)] lp-shot-xs leading-[1.55]">
        <span>Hi Maya,</span>
        <span>You asked about a darker roast for the winter menu. We roast one on Monday and can send 5 kg by Wednesday.</span>
        <span className="text-ink-3">Shall I hold a bag for you?</span>
      </span>
      <span className="flex items-center justify-between px-[calc(var(--u)*10)] py-[calc(var(--u)*6)] border-t border-line">
        <span className="lp-shot-xs text-ink-3">40 written, each its own</span>
        <span className={`${pill} font-semibold text-[#ffffff]`} style={{ background: "var(--color-d-pr)" }}>Send</span>
      </span>
    </span>
  );
  if (kind === "summary") return (
    <span className="lp-shot grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] bg-surface text-ink">
      <span className="grid content-start gap-[calc(var(--u)*4)] p-[calc(var(--u)*10)] bg-sunk border-r border-line">
        <span className={`${pill} justify-self-start font-semibold text-[#ffffff]`} style={{ background: "#d93d3d" }}>PDF</span>
        <span className="lp-shot-xs font-semibold leading-[1.3]">Shop lease, 64 pages</span>
        {[92, 80, 88, 70, 94, 60, 85, 76, 90, 55, 82, 68].map((w, k) => <span key={k} className="h-[calc(var(--u)*3)] rounded-full bg-ink/15" style={{ width: `${w}%` }} />)}
      </span>
      <span className="grid content-start gap-[calc(var(--u)*6)] p-[calc(var(--u)*10)]">
        <span className="lp-shot-xs font-semibold text-ink-3">In five lines</span>
        {[["Rent", "Up 3% each year"], ["Term", "5 years, a break at year 3"], ["Repairs", "Inside only, yours"], ["Deposit", "Three months"], ["Watch", "No sublet without consent"]].map(([k, v], i) => (
          <span key={k} className="grid gap-[calc(var(--u)*1)]">
            <b className="lp-shot-xs font-semibold" style={i === 4 ? { color: "#b4231a" } : undefined}>{k}</b>
            <span className="lp-shot-xs text-ink-2 leading-[1.35]">{v}</span>
          </span>
        ))}
      </span>
    </span>
  );
  if (kind === "translate") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)] bg-surface text-ink">
      <span className="flex flex-wrap gap-[calc(var(--u)*4)] p-[calc(var(--u)*8)] border-b border-line">
        {["English", "French", "Spanish", "German"].map((n, k) => <span key={n} className={`${pill} font-semibold ${k === 1 ? "bg-ink text-paper" : "bg-sunk text-ink-2"}`}>{n}</span>)}
      </span>
      <span className="grid grid-rows-2">
        <span className="grid content-center gap-[calc(var(--u)*4)] p-[calc(var(--u)*10)] border-b border-line">
          <span className="lp-shot-xs text-ink-3">English</span>
          <span className="font-display font-[800] leading-[1.15] tracking-[-0.02em]" style={{ fontSize: t(12) }}>Fresh bread every morning, baked in Leeds.</span>
        </span>
        <span className="grid content-center gap-[calc(var(--u)*4)] p-[calc(var(--u)*10)]" style={{ background: "var(--color-d-in-room)" }}>
          <span className="lp-shot-xs text-ink-3">French</span>
          <span className="font-display font-[800] leading-[1.15] tracking-[-0.02em]" style={{ fontSize: t(12) }}>Du pain frais chaque matin, cuit à Leeds.</span>
          <span className="lp-shot-xs text-ink-2">Site, menu and labels, 4 languages</span>
        </span>
      </span>
    </span>
  );
  if (kind === "review") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] bg-paper text-ink">
      <FileBar letter="W" tone="#2b579a" name="Supplier agreement.docx" />
      <span className="grid content-center gap-[calc(var(--u)*7)] p-[calc(var(--u)*10)]">
        <span className="grid gap-[calc(var(--u)*3)]">
          <span className="lp-shot-xs font-semibold">4. Payment</span>
          {[90, 72].map((w, k) => <span key={k} className="h-[calc(var(--u)*3)] rounded-full bg-ink/15" style={{ width: `${w}%` }} />)}
        </span>
        <span className="grid gap-[calc(var(--u)*3)] p-[calc(var(--u)*7)] rounded-[calc(var(--u)*6)]" style={{ background: "#fde8e4", boxShadow: "inset calc(var(--u) * 3) 0 0 #d93d3d" }}>
          <span className="lp-shot-xs font-semibold">7. Liability</span>
          <span className="lp-shot-xs leading-[1.45]">The supplier is liable without limit for any loss.</span>
        </span>
        <span className="grid gap-[calc(var(--u)*2)] p-[calc(var(--u)*7)] rounded-[calc(var(--u)*6)] bg-sunk">
          <span className="lp-shot-xs font-semibold" style={{ color: "#b4231a" }}>Risk with no cap</span>
          <span className="lp-shot-xs text-ink-2 leading-[1.4]">Cap it at the value of the contract.</span>
        </span>
      </span>
      <span className="flex items-center justify-between px-[calc(var(--u)*10)] py-[calc(var(--u)*6)] border-t border-line"><span className="lp-shot-xs text-ink-3">12 clauses read</span><span className="lp-shot-xs font-semibold">3 to change</span></span>
    </span>
  );
  if (kind === "spec") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*8)] bg-surface text-ink p-[calc(var(--u)*12)]">
      <span className="grid gap-[calc(var(--u)*2)]"><span className="lp-shot-xs text-ink-3">Spec · version 2</span><span className="font-display font-[800] leading-[1.05] tracking-[-0.02em]" style={{ fontSize: t(14) }}>Table booking</span></span>
      <span className="grid content-center gap-[calc(var(--u)*6)]">
        <span className="lp-shot-xs font-semibold text-ink-3">As a guest, I can</span>
        {([["Pick a time in two taps", true], ["Get a text the day before", true], ["Move or cancel my table", true], ["Pay a deposit for six or more", false]] as const).map(([n, done]) => (
          <span key={n} className="flex items-center gap-[calc(var(--u)*7)]">
            <span className="grid place-items-center shrink-0 size-[calc(var(--u)*12)] rounded-[calc(var(--u)*3)]" style={done ? { background: "var(--color-d-fe)", color: "#ffffff" } : { boxShadow: "inset 0 0 0 1.5px var(--color-line)" }}>
              {done && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className="size-[80%]"><path d="M5 12.5l4.5 4.5L19 7" /></svg>}
            </span>
            <span className="lp-shot-xs">{n}</span>
          </span>
        ))}
      </span>
      <span className="flex flex-wrap gap-[calc(var(--u)*4)] border-t border-line pt-[calc(var(--u)*6)]">
        <span className={`${pill} bg-sunk text-ink-2 font-semibold`}>4 screens</span>
        <span className={`${pill} bg-sunk text-ink-2 font-semibold`}>Phone and desktop</span>
        <span className={`${pill} font-semibold text-[#ffffff]`} style={{ background: "var(--color-d-fe)" }}>Ready to build</span>
      </span>
    </span>
  );
  if (kind === "social") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] bg-surface text-ink">
      <span className="flex items-center gap-[calc(var(--u)*6)] p-[calc(var(--u)*8)]">
        <span className="grid place-items-center size-[calc(var(--u)*18)] rounded-full font-display font-[800] text-[#ffffff]" style={{ background: "var(--color-d-rs)", fontSize: t(8) }}>E</span>
        <span className="grid"><span className="lp-shot-xs font-semibold">Ember Roasters</span><span className="lp-shot-xs text-ink-3">Friday, 9:00</span></span>
      </span>
      <Photo name="forest" className="h-full" />
      <span className="grid gap-[calc(var(--u)*5)] p-[calc(var(--u)*8)]">
        <span className="lp-shot-xs leading-[1.45]">The winter roast lands Friday. The first 50 bags come with a free cup.</span>
        <span className="flex flex-wrap items-center gap-[calc(var(--u)*4)]">
          {["Instagram", "LinkedIn", "X"].map((n) => <span key={n} className={`${pill} bg-sunk text-ink-2 font-semibold`}>{n}</span>)}
          <span className={`${pill} ml-auto font-semibold text-[#ffffff]`} style={{ background: "var(--color-d-rs)" }}>12 planned</span>
        </span>
      </span>
    </span>
  );
  if (kind === "reply") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] bg-surface text-ink">
      <span className="flex items-center justify-between gap-[calc(var(--u)*6)] px-[calc(var(--u)*10)] py-[calc(var(--u)*6)] border-b border-line">
        <span className="lp-shot-xs font-semibold">Support · 3 open</span>
        <span className={`${pill} bg-verified-room text-verified-deep font-semibold`}>Answered in 2 min</span>
      </span>
      <span className="grid content-center gap-[calc(var(--u)*8)] p-[calc(var(--u)*10)]">
        <span className="justify-self-start max-w-[85%] lp-shot-xs px-[calc(var(--u)*8)] py-[calc(var(--u)*5)] rounded-[calc(var(--u)*8)] bg-sunk leading-[1.45]">My order came with the wrong grind. Can you help?</span>
        <span className="justify-self-end max-w-[88%] lp-shot-xs px-[calc(var(--u)*8)] py-[calc(var(--u)*5)] rounded-[calc(var(--u)*8)] bg-verified-room text-verified-deep leading-[1.45]">Sorry, Sam. A fresh bag in espresso grind ships today. No need to send the first one back.</span>
      </span>
      <span className="flex flex-wrap gap-[calc(var(--u)*4)] px-[calc(var(--u)*10)] py-[calc(var(--u)*6)] border-t border-line">
        {["Send", "Edit", "Hand to a person"].map((n, k) => <span key={n} className={`${pill} font-semibold ${k ? "bg-sunk text-ink-2" : "bg-ink text-paper"}`}>{n}</span>)}
      </span>
    </span>
  );
  if (kind === "bizplan") return (
    <span className="lp-shot grid grid-rows-[auto_auto_minmax(0,1fr)] bg-paper text-ink">
      <FileBar letter="W" tone="#2b579a" name="Business plan.docx" />
      <span className="grid gap-[calc(var(--u)*2)] px-[calc(var(--u)*10)] pt-[calc(var(--u)*10)]">
        <span className="font-display font-[800] leading-[1.05] tracking-[-0.02em]" style={{ fontSize: t(14) }}>Ember Roasters</span>
        <span className="lp-shot-xs text-ink-3">Business plan · year one</span>
      </span>
      <span className="grid grid-cols-2 content-center gap-[calc(var(--u)*5)] p-[calc(var(--u)*10)]">
        {[["The market", "Large, and growing"], ["Customers", "Cafes in the north"], ["The team", "Four, two roasters"], ["The numbers", "Even by month 14"], ["The risks", "Bean prices, rent"], ["The ask", "A seed round"]].map(([h, v], k) => (
          <span key={h} className="grid gap-[calc(var(--u)*1)] p-[calc(var(--u)*6)] rounded-[calc(var(--u)*6)] bg-sunk">
            <span className="lp-shot-xs font-semibold">{k + 1}. {h}</span>
            <span className="lp-shot-xs text-ink-3 leading-[1.3]">{v}</span>
          </span>
        ))}
      </span>
    </span>
  );
  if (kind === "debug") return (
    <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] bg-[#221534] text-[#c6bdd6]">
      <span className="flex items-center justify-between h-[calc(var(--u)*20)] px-[calc(var(--u)*10)] border-b border-white/10"><span className="lp-shot-xs text-[#fdfbff]">checkout.ts</span><span className="lp-shot-xs font-semibold text-[#ff8a70]">1 bug found</span></span>
      <span className="grid content-center gap-[calc(var(--u)*1)] py-[calc(var(--u)*6)]">
        {([[" ", "const total = items.reduce("], ["-", "  (s, i) => s + i.price, 0);"], ["+", "  (s, i) => s + i.price * i.qty, 0);"], [" ", "return withFee(total);"]] as const).map(([m, l], k) => (
          <span key={k} className="lp-shot-code flex gap-[calc(var(--u)*6)] px-[calc(var(--u)*10)] py-[calc(var(--u)*2)] whitespace-nowrap overflow-hidden" style={m === "-" ? { background: "rgb(229 72 77 / .2)" } : m === "+" ? { background: "rgb(18 183 106 / .2)" } : undefined}>
            <span className={m === "-" ? "text-[#ff8a70]" : m === "+" ? "text-[#5fe0a1]" : "text-[#877b9e]"}>{m}</span><span>{l}</span>
          </span>
        ))}
        <span className="grid gap-[calc(var(--u)*2)] mx-[calc(var(--u)*10)] mt-[calc(var(--u)*8)] p-[calc(var(--u)*7)] rounded-[calc(var(--u)*7)] lp-shot-xs leading-[1.45]" style={{ background: "rgb(253 251 255 / .08)" }}>
          <b className="text-[#fdfbff]">The quantity was left out</b>
          <span>Two bags were charged as one. Fixed, with a test.</span>
        </span>
      </span>
      <span className="flex items-center h-[calc(var(--u)*22)] px-[calc(var(--u)*10)] bg-[#12b76a]/15 lp-shot-xs text-[#5fe0a1] font-semibold">12 tests passed</span>
    </span>
  );
  if (kind === "flow") {
    const steps: [IconName, string, string][] = [["money", "A job is paid", "When"], ["doc", "Send the invoice", "Pantara AI"], ["inbox", "Thank the client", "Pantara AI"], ["wire", "Post it on the Wire", "Pantara AI"]];
    return (
      <span className="lp-shot grid grid-rows-[auto_minmax(0,1fr)_auto] gap-[calc(var(--u)*6)] bg-surface text-ink p-[calc(var(--u)*12)]">
        <span className="flex items-center justify-between gap-[calc(var(--u)*6)]"><span className="lp-shot-xs font-semibold">After every paid job</span><span className={`${pill} font-semibold`} style={{ background: "var(--color-d-gr-room)", color: "var(--color-d-gr-deep)" }}>Runs on its own</span></span>
        <span className="grid content-center">
          {steps.map(([ic, n, who], k) => (
            <Fragment key={n}>
              {k > 0 && <span aria-hidden className="ml-[calc(var(--u)*11)] w-[2px] h-[calc(var(--u)*9)] bg-line" />}
              <span className="grid grid-cols-[calc(var(--u)*24)_minmax(0,1fr)_auto] items-center gap-[calc(var(--u)*7)]">
                <span className="grid place-items-center size-[calc(var(--u)*24)] rounded-[calc(var(--u)*7)]" style={k ? { background: "var(--color-d-gr-room)", color: "var(--color-d-gr-deep)" } : { background: "var(--color-d-gr)", color: "#1b1420" }}><Icon name={ic} size={12} className="size-[calc(var(--u)*13)]" /></span>
                <span className="lp-shot-xs font-semibold truncate">{n}</span>
                <span className="lp-shot-xs text-ink-3">{who}</span>
              </span>
            </Fragment>
          ))}
        </span>
        <span className="flex items-center justify-between border-t border-line pt-[calc(var(--u)*6)]"><span className="lp-shot-xs text-ink-3">Ran this week</span><span className="lp-shot-xs font-semibold tabular-nums">18 times</span></span>
      </span>
    );
  }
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
  const visibility = useTransform(opacity, (v) => (v <= 0.01 ? "hidden" : "visible"));
  const zIndex = useTransform(() => (on ? 200 : 100 - Math.round(Math.abs(k.get()) * 10)));
  const rise = useTransform(lift, (v) => `${v}%`);
  const straight = useTransform(() => -turn(k.get(), p.get()) * level.get());
  return (
    <m.li className="lp-fan-card" data-on={on || undefined} style={{ x, y, rotateZ, rotateY, scale, opacity, visibility, zIndex, transformPerspective: 1800 }}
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
      <OnlyHere />
      <div className="justify-self-center"><Cta href="/market" tone="ink">See what is open</Cta></div>
    </section>
  );
}
