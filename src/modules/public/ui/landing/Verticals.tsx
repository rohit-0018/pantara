"use client";
// The automated verticals (Kirill, 2026-12-03: "when you click on someone's profile it instantly highlights where applicable the verticals
// (ie, user A runs this company, you own a part of a company which makes x parts, this can fit into user A's supply chain and save costs) or
// (user A knows someone who has built this company 2 months ago, your company could be a client for them and directly do a joint venture)
// ... imagine us as the home for all of business, including socialfi, the race"). A profile is opened, a light reads down it, and the places
// your business and theirs fit come up beside it, each joined to the card by a line that draws itself: a supply chain, a client, a joint
// venture, someone you both know. Three people take turns while the band is in view, until a reader picks one. Under it, everything the
// home of business holds, the coming ones said as coming. The people and their companies are placeholders (public/landing/people).
// With reduced motion nothing turns or draws; the first profile stands with its fits.
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m, useInView, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "@/ui/icons";
import { EASE, Eyebrow, Fill } from "./Bits";
import "./landing-v.css";

type Fit = { kind: string; icon: IconName; hue: string; ink: string; line: string; gain: string };
type Person = { photo: string; name: string; role: string; company: string; what: string; fits: Fit[] };
const SUPPLY = { kind: "Supply chain", icon: "building", hue: "var(--color-verified)", ink: "#0d2417" } as const;
const CLIENT = { kind: "A client", icon: "work", hue: "var(--color-d-pr)", ink: "#ffffff" } as const;
const VENTURE = { kind: "Joint venture", icon: "people", hue: "var(--house-accent)", ink: "#241447" } as const;
const KNOWN = { kind: "Someone you know", icon: "you", hue: "var(--color-d-cp)", ink: "#1b1420" } as const;
const CAPITAL = { kind: "Capital", icon: "chart", hue: "var(--color-brand)", ink: "#1b1420" } as const;

const PEOPLE: Person[] = [
  { photo: "/landing/people/p11.jpg", name: "Amara Okafor", role: "Owner", company: "Tinplate Works", what: "Makes tins and packaging, Leeds",
    fits: [
      { ...SUPPLY, line: "Your roastery buys tins. Tinplate Works makes them, closer and cheaper.", gain: "About £4,200 a year saved" },
      { ...SUPPLY, kind: "Your shares", line: "You own 12% of Kiln Labs, which makes lids. They fit her line.", gain: "A new buyer for Kiln Labs" },
      { ...CLIENT, line: "She ships 40,000 tins every month and has no site that takes orders.", gain: "Your studio could build it" },
    ] },
  { photo: "/landing/people/p12.jpg", name: "Leo Brandt", role: "Founder", company: "Orbit Pay", what: "Card payments for small shops, two months old",
    fits: [
      { ...KNOWN, line: "Amara Okafor knows Leo. She can introduce you.", gain: "One step away" },
      { ...CLIENT, line: "Your three shops take cards. Orbit Pay wants its first ten clients.", gain: "Launch pricing, first in line" },
      { ...VENTURE, line: "Your shops and their payments: a loyalty card for both.", gain: "A joint venture, drawn up here" },
    ] },
  { photo: "/landing/people/p13.jpg", name: "Priya Nair", role: "Head of growth", company: "Bloom and Co", what: "Retail brand, raising a seed round",
    fits: [
      { ...CAPITAL, line: "Bloom is raising on Capital markets. You back retail.", gain: "Read the raise, checked" },
      { ...CLIENT, line: "Bloom buys launch campaigns. Your studio ran four this year.", gain: "A job you could take" },
      { ...KNOWN, line: "You are both in the Retail society.", gain: "Write to her there" },
    ] },
];
const TURN = 7000;

/** Everything the home of business holds, the coming ones said as coming. */
const HOME: [string, boolean?][] = [["Market"], ["The Studio"], ["Pantara AI"], ["Societies"], ["Capital markets"], ["Business analytics"], ["Private messages"],
  ["Records and profiles"], ["Pantara Life, SocialFi", true], ["The Race", true], ["Network", true], ["Workroom", true]];

function Scene({ p, still }: { p: Person; still: boolean }) {
  const go = (d: number) => (still ? {} : { initial: { opacity: 0, x: 26 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -14, transition: { duration: 0.2, delay: 0 } }, transition: { duration: 0.55, ease: EASE, delay: d } });
  return (
    <m.div key={p.name} className="lp-vx" {...(still ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.3 } })}>
      {/* the profile, opened: a light reads down it */}
      <div className="lp-vx-card">
        {!still && <m.span aria-hidden className="lp-vx-scan" initial={{ y: "-10%", opacity: 1 }} animate={{ y: "1100%", opacity: [1, 1, 0] }} transition={{ duration: 1, ease: [0.4, 0, 0.2, 1], delay: 0.15 }} />}
        <span className="lp-vx-photo"><Image src={p.photo} alt={p.name} fill sizes="120px" className="object-cover" /></span>
        <span className="grid gap-[calc(var(--u)*2)] min-w-0">
          <b className="lp-vx-name">{p.name}</b>
          <span className="lp-sm text-ink-2">{p.role}, {p.company}</span>
          <span className="lp-xs text-ink-3">{p.what}</span>
        </span>
      </div>
      {/* where your business and theirs fit, each joined to the card */}
      <ul className="lp-vx-fits">
        {p.fits.map((f, i) => (
          <m.li key={f.line} className="lp-vx-fit" style={{ "--c": f.hue, "--k": f.ink } as React.CSSProperties} {...go(0.9 + i * 0.22)}>
            <svg aria-hidden className="lp-vx-wire" viewBox="0 0 40 10" preserveAspectRatio="none">
              <m.path d="M0 5 H40" initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, ease: EASE, delay: 0.8 + i * 0.22 }} />
            </svg>
            <span className="lp-vx-icon"><Icon name={f.icon} size={18} /></span>
            <span className="grid gap-[calc(var(--u)*4)] min-w-0">
              <span className="lp-vx-kind">{f.kind}</span>
              <span className="lp-sm text-ink">{f.line}</span>
              <span className="lp-xs font-semibold text-ink-2">{f.gain}</span>
            </span>
          </m.li>
        ))}
      </ul>
    </m.div>
  );
}

export function Verticals() {
  const still = !!useReducedMotion();
  const band = useRef<HTMLElement>(null);
  const seen = useInView(band, { margin: "-25% 0px" });
  const [on, setOn] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (still || held || !seen) return;
    const t = setTimeout(() => setOn((i) => (i + 1) % PEOPLE.length), TURN);
    return () => clearTimeout(t);
  }, [on, still, held, seen]);
  const p = PEOPLE[on]!;
  return (
    <section ref={band} id="verticals" aria-labelledby="lp-vt-h" className="grid gap-[calc(var(--u)*56)]">
      <div className="grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-[calc(var(--u)*40)] lg:gap-[calc(var(--u)*64)] items-start">
        <div className="grid gap-[calc(var(--u)*28)] content-start lg:sticky lg:top-[calc(var(--u)*120)]">
          <div className="grid gap-[calc(var(--u)*20)] justify-items-start">
            <Eyebrow>Automated verticals</Eyebrow>
            <Fill kind="mask" id="lp-vt-h" lines={["Open a profile.", "See where you fit."]} className="lp-display lp-d2" />
          </div>
          <div role="tablist" aria-label="Whose profile" className="grid gap-[calc(var(--u)*8)]">
            {PEOPLE.map((x, i) => (
              <button key={x.name} type="button" role="tab" aria-selected={on === i} aria-controls="lp-vt-panel" onClick={() => { setHeld(true); setOn(i); }} className="lp-vx-pick">
                <span className="lp-vx-pick-photo"><Image src={x.photo} alt="" fill sizes="48px" className="object-cover" /></span>
                <span className="grid min-w-0"><b className="lp-sm font-semibold text-ink">{x.name}</b><span className="lp-xs text-ink-3 truncate">{x.company}</span></span>
                {on === i && !still && !held && seen && <m.span key={`t${on}`} aria-hidden className="lp-vx-time" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: TURN / 1000, ease: "linear" }} />}
              </button>
            ))}
          </div>
        </div>
        <div id="lp-vt-panel" role="tabpanel" aria-live="polite" className="grid">
          <AnimatePresence mode="wait" initial={false}>
            <Scene key={p.name} p={p} still={still} />
          </AnimatePresence>
        </div>
      </div>
      <div className="lp-home">
        <h3 className="lp-display lp-d3">The home for all of business.</h3>
        <ul className="flex flex-wrap gap-[calc(var(--u)*10)]">
          {HOME.map(([name, soon], i) => (
            <m.li key={name} className="lp-home-chip" data-soon={soon || undefined} initial={still ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.5, ease: EASE, delay: i * 0.04 }}>
              {name}{soon && <span className="lp-home-soon">Coming soon</span>}
            </m.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
