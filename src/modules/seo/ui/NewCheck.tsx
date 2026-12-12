"use client";
// The guided check (Kirill's review, 2026-11-22: "checks should begin with guided questions and then run against the relevant site or
// market"): four steps in one card, your site, the markets, what matters, then a review that runs the real seo.scan (scanAction) with
// the site and the markets. What matters has no field in the scan yet, so it stays on this screen and says Sample.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { Outcome } from "@/core/act";
import { ActForm } from "@/ui/ActForm";
import { Button, ButtonLink, Field, Input } from "@/ui/prim";
import { WhyNot } from "@/ui/WhyNot";
import { Icon } from "@/ui/icons";
import { scanAction } from "@/app/_actions/seo";
import { AREAS, COMMON_MARKETS, GOALS, MAX_MARKETS, OWN_SITE_CHECKS, SITE_CHECKS, addMarket, hostOf, placeMarket, siteFrom } from "../report";
import { MarketChip, SampleTag } from "./bits";
import { MARKET_NAMES, ALL_MARKETS } from "../geo";
import { PREFILL_EVENT, type Prefill } from "./prefill";

type Gate = { ok: true } | { ok: false; why: string };

const STEPS = [
  { label: "Your site", ask: "Which site should engines find?", line: "" },
  { label: "Markets", ask: "Where should people find you?", line: "Countries or languages, up to five. Optional." },
  { label: "What matters", ask: "What matters most?", line: "Pick any." },
  { label: "Review", ask: "Ready to check", line: "One check at a time. It lands below." },
] as const;
const GOAL_ICON: Record<string, "search" | "ask" | "people" | "market"> = { google: "search", ai: "ask", local: "people", abroad: "market" };
const AREA_LABEL = Object.fromEntries(AREAS.map((a) => [a.id, a.label.toLowerCase()]));
const PICKED: CSSProperties = { background: "var(--color-brand)", color: "#1b1420" }; // ink literal on persimmon: the night flips --color-ink to white
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function NewCheck({ included, planName, gate, busy, recent, hadScans, site: carried }: {
  included: boolean; planName: string; gate: Gate;
  /** the host of a scan still queued or running: one check at a time (seo.scan refuses a second) */ busy: string | null;
  /** sites checked before, newest first, for a one-press start */ recent: string[]; hadScans: boolean;
  /** a site carried from a project's page (/seo/site?site=), already in the box */ site?: string;
}) {
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState(carried ?? "");
  const [siteErr, setSiteErr] = useState<string | null>(null);
  const [markets, setMarkets] = useState<string[]>([]);
  const [other, setOther] = useState("");
  const [said, setSaid] = useState<string | null>(null);
  const [goals, setGoals] = useState<string[]>([]);
  const [started, setStarted] = useState<string | null>(null);
  const card = useRef<HTMLElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const siteBox = useRef<HTMLInputElement>(null);
  const moved = useRef(false);
  const site = siteFrom(typed);
  const url = site.ok ? site.url : "";

  // a step change puts focus on the new step's question, so a screen reader hears where it is; never on the first draw
  useEffect(() => {
    if (!moved.current) return;
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" });
  }, [step, started]);
  const go = (n: number) => { moved.current = true; setStep(n); };

  useEffect(() => {
    const on = (e: Event) => {
      const p = (e as CustomEvent<Prefill>).detail;
      setTyped(p.site); setSiteErr(null); setMarkets(p.markets.slice(0, MAX_MARKETS)); setSaid(null); setStarted(null);
      moved.current = true; setStep(3);
      card.current?.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" });
    };
    window.addEventListener(PREFILL_EVENT, on);
    return () => window.removeEventListener(PREFILL_EVENT, on);
  }, []);

  // memoised: ActForm runs onDone from an effect that lists it, so a new function each render would run it again
  const done = useCallback((o: Outcome) => { if (o.ok) { moved.current = true; setStarted(o.says); } }, []);

  if (!included) return (
    <section aria-labelledby="new-check-h" className="arrive rounded-[20px] bg-surface p-5 md:p-7 grid gap-3" style={{ "--delay": "60ms" } as CSSProperties}>
      <h2 id="new-check-h" className="font-display font-[800] text-[20px] tracking-[-0.02em]">New check</h2>
      <p className="text-[14.5px] text-ink-2 max-w-[60ch]"><b className="text-ink">SEO & GEO is part of House.</b> {planName} does not include checks{hadScans ? "; your earlier checks stay below" : ""}.</p>
      <ButtonLink href="/premium#plan-house" tone="dark" className="justify-self-start">See House on Plans <span aria-hidden>→</span></ButtonLink>
    </section>
  );
  if (!gate.ok) return gate.why ? (
    <section aria-labelledby="new-check-h" className="arrive rounded-[20px] bg-surface p-5 md:p-7 grid gap-2" style={{ "--delay": "60ms" } as CSSProperties}>
      <h2 id="new-check-h" className="font-display font-[800] text-[20px] tracking-[-0.02em]">New check</h2>
      <WhyNot why={gate.why} />
    </section>
  ) : null;

  const nextFromSite = () => {
    if (!site.ok) { setSiteErr(site.why); siteBox.current?.focus(); return; }
    setSiteErr(null); go(1);
  };
  const toggle = (m: string) => {
    if (m === ALL_MARKETS) { const on = markets.includes(ALL_MARKETS); setMarkets(on ? [] : [ALL_MARKETS]); setSaid(on ? "All taken out." : "Every language the site declares will be checked."); return; }
    if (markets.includes(ALL_MARKETS)) setMarkets([]);
    if (markets.includes(m)) { setMarkets(markets.filter((x) => x !== m)); setSaid(`${m} taken out.`); return; }
    const r = addMarket(markets, m);
    setMarkets(r.list); setSaid(r.why ?? `${m} in · read in ${placeMarket(m).langName ?? "its language"}.`);
  };
  const add = () => {
    let list = markets; const notes: string[] = [];
    for (const part of other.split(",").map((x) => x.trim()).filter(Boolean)) { // "UK, Brazil" adds both
      const r = addMarket(list, part); list = r.list;
      const p = placeMarket(part);
      notes.push(r.why ?? (p.lang ? `${p.name} in · read in ${p.langName}.` : `${p.name} in. Pantara cannot place it, so it is noted, not scored.`));
    }
    if (!notes.length) { setSaid("Type a country or a language."); return; }
    setMarkets(list); setSaid(notes.join(" ")); if (list !== markets) setOther("");
  };
  const toggleGoal = (id: string) => setGoals(goals.includes(id) ? goals.filter((g) => g !== id) : [...goals, id]);
  const summary = [site.ok ? hostOf(url) : "Not set", markets.includes(ALL_MARKETS) ? "All the site's markets" : markets.length ? markets.join(", ") : "Site only", goals.length ? `${goals.length} picked` : "Any", busy ? "One running" : ""];
  const extras = markets.filter((m) => !(COMMON_MARKETS as readonly string[]).includes(m));
  const s = STEPS[step]!;

  return (
    // restyled 2026-11-28 ("restyle"): a hairline card, no shadow; the steps a quiet column joined by a line, the one you are on tinted
    <section ref={card} aria-labelledby="new-check-h" className="arrive rounded-[22px] bg-surface border border-line overflow-hidden grid md:grid-cols-[260px_1fr] lg:grid-cols-[280px_1fr] scroll-mt-24" style={{ "--delay": "60ms" } as CSSProperties}>
      <div className="p-5 md:p-6 grid gap-4 content-start border-b md:border-b-0 md:border-r border-line bg-[color-mix(in_srgb,var(--color-sunk)_45%,var(--color-surface))]">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="new-check-h" className="font-display font-[800] text-[20px] tracking-[-0.02em]">New check</h2>
          <span className="text-[12px] text-ink-3 tabular-nums">{started ? "Started" : `Step ${step + 1} of ${STEPS.length}`}</span>
        </div>
        <div aria-hidden className="flex gap-1">
          {STEPS.map((x, i) => <span key={x.label} className="h-1.5 flex-1 rounded-full transition-colors duration-300" style={{ background: started || i <= step ? "var(--color-brand)" : "var(--color-line)" }} />)}
        </div>
        <ol className="hidden md:grid gap-1 pt-1">
          {STEPS.map((x, i) => {
            const now = !started && i === step;
            const ticked = !!started || i < step;
            const can = !started && !now && (i <= step || site.ok);
            return (
              <li key={x.label} className="relative">
                {/* the line that joins one step to the next, from under this marker to the next one */}
                {i < STEPS.length - 1 && <span aria-hidden className="absolute left-[25px] top-[42px] bottom-[-10px] w-px" style={{ background: ticked ? "var(--color-brand)" : "var(--color-line)" }} />}
                <button type="button" disabled={!can} aria-current={now ? "step" : undefined} onClick={() => go(i)}
                  className={`relative w-full flex items-start gap-3 rounded-[14px] p-2.5 text-left enabled:cursor-pointer transition-colors motion-reduce:transition-none ${now ? "bg-[color:var(--tint-brand)]" : "enabled:hover:bg-[color:var(--tint-brand)]"}`}>
                  <Marker n={i + 1} ticked={ticked && !now} now={now} />
                  <span className="grid min-w-0">
                    <span className={`text-[13.5px] font-semibold ${now ? "text-ink" : "text-ink-2"}`}>{x.label}</span>
                    {summary[i] && <span className="text-[12px] text-ink-3 truncate">{summary[i]}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="p-5 md:p-7 min-w-0">
        {started ? (
          <div className="seo-step grid gap-4 content-start">
            <p className="text-[12.5px] font-semibold text-ink-3">Started</p>
            <h3 ref={head} tabIndex={-1} className="font-display font-[800] text-[24px] tracking-[-0.03em] leading-[1.05] outline-none break-all">Checking {hostOf(url)}</h3>
            <p role="status" className="text-[14px] text-ink-2 max-w-[60ch]">{started}</p>
            <Button type="button" tone="line" className="justify-self-start" onClick={() => { setStarted(null); setTyped(""); setMarkets([]); setGoals([]); setSaid(null); go(0); }}>Plan another check</Button>
          </div>
        ) : (
          <div key={step} className="seo-step grid gap-5 content-start">
            <div className="grid gap-1">
              <h3 ref={head} tabIndex={-1} className="font-display font-[800] text-[26px] md:text-[30px] tracking-[-0.035em] leading-[1.05] outline-none">{s.ask}</h3>
              {s.line && <p className="text-[13.5px] text-ink-2 flex items-center gap-2 flex-wrap">{s.line}</p>}
            </div>

            {step === 0 && (
              <form noValidate onSubmit={(e) => { e.preventDefault(); nextFromSite(); }} className="grid gap-4 max-w-[560px]">
                {/* always a hint: ui/prim Field re-keys its control when its first note appears, which remounted the box and dropped focus */}
                <Field label="Your site" hint="A bare address works; https is added." error={siteErr ?? undefined}>
                  <Input ref={siteBox} value={typed} onChange={(e) => { setTyped(e.target.value); setSiteErr(null); }} type="text" inputMode="url" autoComplete="url" spellCheck={false} placeholder="yourcompany.com" />
                </Field>
                {recent.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] text-ink-3">Checked before</span>
                    {recent.map((r) => <button key={r} type="button" onClick={() => { setTyped(r); setSiteErr(null); }} className="inline-flex items-center h-8 px-3 rounded-full bg-sunk text-[13px] font-semibold text-ink-2 cursor-pointer hover:bg-[color:var(--tint-brand)] hover:text-ink transition-colors">{hostOf(r)}</button>)}
                  </div>
                )}
                <Nav />
              </form>
            )}

            {step === 1 && (
              <form noValidate onSubmit={(e) => { e.preventDefault(); go(2); }} className="grid gap-4">
                <div role="group" aria-label="Markets" className="flex flex-wrap gap-2">
                  <button type="button" aria-pressed={markets.includes(ALL_MARKETS)} onClick={() => toggle(ALL_MARKETS)} style={markets.includes(ALL_MARKETS) ? PICKED : undefined}
                    className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${markets.includes(ALL_MARKETS) ? "" : "bg-sunk text-ink-2 hover:bg-[color:var(--tint-brand)] hover:text-ink"}`}>
                    {markets.includes(ALL_MARKETS) && <Icon name="check" size={14} />}All the site&apos;s markets
                  </button>
                  {[...COMMON_MARKETS, ...extras.filter((m) => m !== ALL_MARKETS)].map((m) => {
                    const on = markets.includes(m); const p = placeMarket(m);
                    return (
                      <button key={m} type="button" aria-pressed={on} onClick={() => toggle(m)} style={on ? PICKED : undefined}
                        className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${on ? "" : "bg-sunk text-ink-2 hover:bg-[color:var(--tint-brand)] hover:text-ink"}`}>
                        {on && <Icon name="check" size={14} />}{p.name}{p.lang && <span className={`text-[12px] ${on ?"":"text-ink-3"}`}>{p.lang}</span>}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2 items-end max-w-[560px]">
                  <div className="flex-1 min-w-0">
                    <Field label="Another country or language">
                      <Input list="seo-markets" value={other} onChange={(e) => setOther(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} placeholder="Pick from the list: Portugal, or Portuguese" />
                    </Field>
                    <datalist id="seo-markets">{MARKET_NAMES.filter((m) => !markets.includes(m)).map((m) => <option key={m} value={m} />)}</datalist>
                  </div>
                  <Button type="button" tone="line" onClick={add}>Add</Button>
                </div>
                <p aria-live="polite" className="text-[12.5px] text-ink-2 min-h-[1.25em]">{said}</p>
                <p className="text-[12.5px] text-ink-3 tabular-nums -mt-3">{markets.length} of {MAX_MARKETS}{markets.length === 0 ? " · with none, the site alone is read" : ""}</p>
                <Nav onBack={() => go(0)} />
              </form>
            )}

            {step === 2 && (
              <form noValidate onSubmit={(e) => { e.preventDefault(); go(3); }} className="grid gap-4">
                <div role="group" aria-label="What matters" className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-[720px]">
                  {GOALS.map((g) => {
                    const on = goals.includes(g.id);
                    return (
                      <button key={g.id} type="button" aria-pressed={on} onClick={() => toggleGoal(g.id)}
                        className={`flex items-center gap-3 rounded-[16px] border p-3.5 text-left cursor-pointer transition-colors duration-200 motion-reduce:transition-none ${on ? "border-brand bg-[color:var(--tint-brand)]" : "border-line bg-surface hover:bg-[color:var(--tint-brand)]"}`}>
                        <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[10px] bg-sunk text-ink"><Icon name={GOAL_ICON[g.id] ?? "search"} size={18} /></span>
                        <span className="grid min-w-0 flex-1">
                          <span className="text-[14px] font-semibold text-ink">{g.label}</span>
                          <span className="text-[12px] text-ink-3">Leads with {g.reads.map((a) => AREA_LABEL[a]).join(" and ")}</span>
                        </span>
                        <span aria-hidden className="grid place-items-center size-5 shrink-0 rounded-[6px]" style={on ? PICKED : { boxShadow: "inset 0 0 0 1.5px var(--color-line)" }}>{on && <Icon name="check" size={13} />}</span>
                      </button>
                    );
                  })}
                </div>
                {goals.includes("abroad") && markets.length < 2 && (
                  <p className="text-[12.5px] text-ink-2">Selling abroad reads best with the markets you sell to. <button type="button" onClick={() => go(1)} className="font-semibold text-ink underline underline-offset-2 cursor-pointer">Add markets</button></p>
                )}
                <Nav onBack={() => go(1)} />
              </form>
            )}

            {step === 3 && (
              <div className="grid gap-4 max-w-[720px]">
                <dl className="rounded-[16px] border border-line divide-y divide-line-2">
                  <Row label="Site" onEdit={() => go(0)}><span className="grid min-w-0"><span className="font-semibold text-ink break-all">{hostOf(url)}</span><span className="text-[12px] text-ink-3 break-all">{url}</span></span></Row>
                  <Row label="Markets" onEdit={() => go(1)}>{markets.includes(ALL_MARKETS) ? <span>Every language the site declares</span> : markets.length ? <span className="flex flex-wrap gap-1.5">{markets.map((m) => <MarketChip key={m} name={m} lang={placeMarket(m).lang} />)}</span> : <span className="text-ink-2">Site only</span>}</Row>
                  <Row label="What matters" onEdit={() => go(2)}>
                    <span className="flex flex-wrap items-center gap-1.5">{goals.length ? GOALS.filter((g) => goals.includes(g.id)).map((g) => <MarketChip key={g.id} name={g.label} />) : <span className="text-ink-2">Not picked</span>}<SampleTag what="kept on this screen; the check does not save them yet" /></span>
                  </Row>
                  <Row label="Runs"><span className="text-ink-2 tabular-nums">{SITE_CHECKS} site checks ({SITE_CHECKS + OWN_SITE_CHECKS} on the website your profile names){markets.includes(ALL_MARKETS) ? " · a check for each language the site declares" : markets.length ? ` · ${markets.length} market check${markets.length === 1 ? "" : "s"}` : ""} · in {planName}</span></Row>
                </dl>
                {busy ? <p role="status" className="text-[13.5px] text-ink-2">A check of <b className="text-ink">{busy}</b> is running. The next one can start when it lands.</p> : (
                  <ActForm action={scanAction} submit="Run check" tone="brand" onDone={done} sayOnLeave={false} after={<Button type="button" tone="quiet" onClick={() => go(2)}>Back</Button>}>
                    <input type="hidden" name="site" value={url} />
                    <input type="hidden" name="markets" value={markets.join(",")} />
                  </ActForm>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function Marker({ n, ticked, now }: { n: number; ticked: boolean; now: boolean }) {
  return (
    <span aria-hidden className="grid place-items-center size-8 shrink-0 rounded-[10px] text-[12.5px] font-bold tabular-nums transition-colors duration-300 bg-surface"
      style={now ? PICKED : ticked ? { background: "var(--color-brand-soft)", color: "var(--color-brand-ink)" } : { boxShadow: "inset 0 0 0 1px var(--color-line)", color: "var(--color-ink-3)" }}>
      {ticked ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path className="seo-tick" d="M5 12.5l4.5 4.5L19 7.5" /></svg> : n}
    </span>
  );
}

/** Next is the step's one bright button; Back sits after it, as ActForm places its `after`. */
function Nav({ onBack }: { onBack?: () => void }) {
  return (
    <div className="flex items-center gap-2 pt-1">
      <Button type="submit">Next <Icon name="arrow" size={16} /></Button>
      {onBack && <Button type="button" tone="quiet" onClick={onBack}>Back</Button>}
    </div>
  );
}

function Row({ label, onEdit, children }: { label: string; onEdit?: () => void; children: React.ReactNode }) {
  // a <dl> row holds only its dt and dd, so Edit lives inside the dd
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] sm:grid-cols-[120px_minmax(0,1fr)] items-start gap-3 px-4 py-3 text-[13.5px]">
      <dt className="text-[12.5px] font-semibold text-ink-3 pt-0.5">{label}</dt>
      <dd className="min-w-0 flex items-start justify-between gap-3">
        <span className="min-w-0">{children}</span>
        {onEdit && <button type="button" onClick={onEdit} aria-label={`Edit ${label.toLowerCase()}`} className="shrink-0 text-[12.5px] font-semibold text-ink-2 hover:text-ink underline-offset-2 hover:underline cursor-pointer">Edit</button>}
      </dd>
    </div>
  );
}
