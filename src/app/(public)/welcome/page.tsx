// The front door, as pantara1's /welcome (legacy/src/app/welcome/page.tsx): the canvas, what settled lately, the fields and the one
// that is busiest, how a job travels, every place, and the way in. Every figure is the real record and is shown only when it is not
// empty; nothing here is a demonstration row.
import { OG_IMAGES } from "@/core/og";
import Link from "next/link";
import { ButtonLink } from "@/ui/prim";
import { stateHue, compact, JOURNEY } from "@/ui/proto";
import { Canvas } from "@/ui/Canvas";
import { TheWay } from "@/ui/TheWay";
import { Mark } from "@/ui/Mark";
import { DoorCursor } from "@/ui/DoorCursor";
import { fieldCatalogue, jobTypesByField, doersByField } from "@/modules/public/queries";
import { stats } from "@/modules/prices/queries";
import { readParams } from "@/core/params";
import { pulse, lastSettled, FIGURES_SOURCE, FEW } from "@/modules/jobs/queries";
import { guideFor } from "@/modules/assistant/guide";
import { PLACES, PLACE_HUE, PLACE_INK, PLACE_LINE } from "@/modules/assistant/places";
import { stepsFor } from "@/modules/accounts/onboarding";
import { viewer } from "@/core/session";
import { fxRates, convertMinor } from "@/core/fx";
import { FieldRail, type RailField } from "@/modules/public/ui/FieldRail";
import { SettledStrip } from "@/modules/public/ui/SettledStrip";
import { Tilt } from "@/ui/fx/Tilt";
import "@/modules/public/ui/front.css";

export const metadata = { title: "Welcome", description: "Meet Pantara: ask anyone for anything, do anything for anyone. Everyone sees how it went, because both sides have to say so.", openGraph: { images: OG_IMAGES, title: "Welcome · Pantara", description: "Meet Pantara: ask anyone for anything, do anything for anyone. Everyone sees how it went, because both sides have to say so.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "twenty-one", "twenty-two", "twenty-three", "twenty-four", "twenty-five"];
const count = (n: number) => WORDS[n] ?? String(n);
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
// the questions after joining, each one used (/start): the listed steps but the last, which only counts, and the one "who" opens
const ANSWERS = stepsFor(true).filter((s) => s.id !== "done").length + 1;
// what Pantara will not do, each one enforced by this build, not promised
const REFUSALS: [string, string][] = [
  ["Nobody writes their own record", "Every line on a record is a job a counterparty ticked. You cannot add a word of it yourself."],
  ["Held money moves on two ticks", "Where the poster chose a hold, it waits until both sides tick the work. A dispute freezes it until a person decides."],
  ["No price from too few jobs", `Under ${FEW} settled jobs in a field, Pantara shows no median rather than a guess.`],
  ["No message past your rule", "Who may write to you is enforced when a message is sent: one outside your rule is held until you open up."],
];
const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

export default async function Welcome({ searchParams }: { searchParams: Promise<{ side?: string }> }) {
  const actor = await viewer();
  // which side of the market the fields answer for (legacy /welcome ?side=): two links, so it works with no script and is served whole
  const side = (await readParams(searchParams)).side === "need" ? "need" : "do";
  const [fields, types, p, settledRows, doers, medians, rates] = await Promise.all([fieldCatalogue(), jobTypesByField(), pulse(actor), lastSettled(actor, 14, true),
    side === "need" ? doersByField(actor) : ({} as Awaited<ReturnType<typeof doersByField>>), side === "need" ? stats({ days: 365 }, actor) : [], fxRates()]);
  // a field's open work in pounds, the canvas's ranking (Differences 7)
  const openGbp = (id: string) => Object.entries(p.openValue).reduce((t, [k, v]) => { const [f, cur] = k.split("|"); return f === id ? t + Number(convertMinor(v, cur!, "GBP", rates) ?? 0n) : t; }, 0);
  const withDoers = fields.filter((f) => f.open && (doers[f.id]?.companies ?? 0) > 0).length;
  const paid = p.settled[0];
  const closed = (p.byState.paid ?? 0) + (p.byState.confirmed ?? 0);
  const withWork = fields.filter((f) => f.open && (p.byField[f.id] ?? 0) > 0).length;
  // the fields as the prototype orders them: by the money open in each, in pounds; a field with none keeps its catalogue place after them
  const rail: RailField[] = fields.map((f, i) => ({ id: f.id, name: f.name, open: f.open, pos: i + 1, gloss: f.gloss, room: f.hue_room, deep: f.hue_deep, kinds: types[f.id] ?? [],
    n: p.byField[f.id] ?? 0, gbp: openGbp(f.id), companies: doers[f.id]?.companies ?? 0, settled: doers[f.id]?.settled ?? 0 }))
    .sort((a, z) => (side === "do" ? z.gbp - a.gbp : 0) || a.pos - z.pos);
  const places = PLACES.map((g) => ({ ...g, items: g.paths.map((path) => ({ path, g: guideFor(path) })).filter((x) => x.g) }));
  const placeCount = places.reduce((t, g) => t + g.items.length, 0);
  const paidFig = paid ? compact(paid.total, paid.currency, false, true) : null;
  // the record along the canvas's foot: only figures that are not empty
  const figures = [
    paidFig && { value: <>{paidFig.symbol}{paidFig.figure}{paidFig.unit}</>, label: "settled and paid" },
    p.open > 0 && { value: p.open, label: actor ? "open you can read" : "open right now" },
    p.withRecord > 0 && { value: p.withRecord, label: "with a record" },
    p.relationships > 0 && { value: p.relationships, label: "confirmed lines" },
  ].filter(Boolean) as { value: React.ReactNode; label: string }[];
  const doors = (<>
    <ButtonLink href={actor ? "/jobs/new" : "/join"} tone="dark" size="lg">{actor ? "Post a job →" : "Get started →"}</ButtonLink>
    <ButtonLink href="/market" tone="line" size="lg" className="bg-surface">Look around first</ButtonLink>
  </>);
  return (
    <div className="grid gap-16 md:gap-[96px] pt-2">
      <DoorCursor />
      {/* the door's arrival (legacy Arrival), for a stranger only: in the served page so nothing flashes, CSS alone, gone by 1.3s and never
          in the way of a click; reduced motion never sees it (globals.css .door-arrival) */}
      {!actor && <div className="door-arrival" aria-hidden><div className="door-arrival-ink" /><Mark size={72} className="door-arrival-mark" /></div>}
      <div className="front-hero grid gap-2">
        <Canvas fields={fields.map((f) => ({ id: f.id, name: f.name, n: p.byField[f.id] ?? 0, open: f.open, hue: f.hue_solid, value: openGbp(f.id) }))}
          lede="Ask anyone for anything. Do anything for anyone. Everyone sees how it went, because both sides have to say so." doors={doors} figures={figures} />
        {figures.length > 0 ? <p className="text-[11.5px] text-ink-3 max-w-[70ch] px-[6.5%] max-[900px]:px-0">{FIGURES_SOURCE}{actor ? "" : " Members also see members-only jobs."}</p>
          : <p className="text-[13.5px] text-ink-2 px-[6.5%] max-[900px]:px-0">Nothing has settled here yet, so there are no figures to show. The first jobs set them.</p>}
        {!actor && <p className="text-[13px] text-ink-2 max-w-[calc(60ch+13%)] px-[6.5%] max-[900px]:px-0">Joining takes a minute. The emailed code lets you post and message; taking work also needs an identity check, which a person reviews.</p>}
      </div>

      {/* what settled lately: each bar as wide as what it settled for, in its field's colour (legacy SettledStrip) */}
      {settledRows.length > 0 && (
        <section className="grid gap-5" aria-labelledby="settled-h">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <h2 id="settled-h" className="display front-h" style={{ fontSize: "clamp(22px, 2.6vw, 32px)", wordSpacing: 0 }}>{closed.toLocaleString("en-GB")} closed, {p.open.toLocaleString("en-GB")} open right now</h2>
            <p className="text-[13px] text-ink-2 max-w-[36ch]">Every bar is a job that closed, as wide as it settled for, in its field&apos;s colour.</p>
          </div>
          <SettledStrip rows={settledRows} />
          {p.open > 0 && <Link href="/market" className="text-[13px] font-semibold">All {p.open} open jobs <span aria-hidden>→</span></Link>}
        </section>
      )}

      <section className="grid gap-6" aria-labelledby="fields">
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <h2 id="fields" className="display front-h max-w-[15ch]" style={{ fontSize: "clamp(34px, 4.6vw, 58px)", wordSpacing: 0 }}>{cap(count(fields.length))} fields.{side === "need"
            ? withDoers > 0 && <><br />{cap(count(withDoers))} {withDoers === 1 ? "has a company" : "have companies"} with finished work</>
            : withWork > 0 && <><br />{cap(count(withWork))} {withWork === 1 ? "has" : "have"} work in {withWork === 1 ? "it" : "them"} today</>}</h2>
          {/* what a field is (client call 2026-10-19, item 2: "are these the brick types?"): a family of work, made of the kinds of job posted in it */}
          <p className="text-[13px] text-ink-2 max-w-[46ch]">A field is a family of work, and every colour in Pantara is one. Each is made of the kinds of job you can post in it, the bricks a bigger piece of work is cut into. Open one and you are in its market.</p>
        </div>
        <div className="wsw justify-self-start" role="group" aria-label="Which side of the market you are on">
          <Link href="/welcome?side=do#fields" scroll={false} className="wsw-opt" data-on={side === "do" ? "" : undefined} aria-current={side === "do" ? "true" : undefined}>I can do something<i>what is open to take</i></Link>
          <Link href="/welcome?side=need#fields" scroll={false} className="wsw-opt" data-on={side === "need" ? "" : undefined} aria-current={side === "need" ? "true" : undefined}>I need something<i>who has finished work here, and at what price</i></Link>
        </div>
        <FieldRail fields={rail} side={side} medians={medians} few={FEW} />
      </section>

      {/* one job, scrolled through its states (legacy TheWay); then what Pantara refuses to do, each true of this build */}
      <div className="rounded-[40px] px-5 md:px-8 pb-8 md:pb-10" style={{ background: "var(--color-d-tk-room)" }}>{/* the prototype's room for it; no overflow here, or the stage stops pinning */}
      <TheWay stations={JOURNEY.map((j) => { const h = stateHue(j.state); return { id: j.state, label: h.label, hue: h.solid, ink: h.deep, line: j.who }; })}
        after="It can also end without settling: disputed, expired, handed back. Each of those is on the record too.">
        <div className="way-refusals grid gap-3 lg:grid-cols-2 pt-6 max-w-[1400px] mx-auto">
          {REFUSALS.map(([b, line]) => <Tilt key={b} max={4} className="front-tile"><p className="way-refusal px-5 py-4"><b>{b}</b><span>{line}</span></p><span aria-hidden className="absolute inset-0 rounded-[inherit] fx-sheen" /></Tilt>)}
          <Link href="/promises" className="text-[13.5px] font-semibold underline underline-offset-2 justify-self-start">What else it will not do <span aria-hidden>→</span></Link>
        </div>
      </TheWay>
      </div>

      {/* every place, as the prototype's front door lists them: what each one is for, in its group's colour */}
      <section className="grid gap-6" aria-labelledby="places-h">
        <h2 id="places-h" className="display front-h" style={{ fontSize: "clamp(30px, 4.4vw, 62px)", wordSpacing: 0 }}>{cap(count(placeCount))} places.<br />Walk into any of them.</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {places.flatMap((g, gi) => g.items.map(({ path, g: guide }) => (
            <Tilt key={path} max={5} className="front-tile">
              <Link href={path} data-cursor-zone={g.group} className="grid gap-1 content-start pl-5 pr-4 py-4 min-w-0 rounded-[18px] hover:opacity-80" style={{ boxShadow: `inset 4px 0 0 ${PLACE_HUE[gi % PLACE_HUE.length]}` }}>
                <b className="text-[19px] font-[650] tracking-[-0.02em] leading-tight" style={{ color: PLACE_INK[gi % PLACE_INK.length] }}>{guide!.name}</b>
                <span className="text-[13px] text-ink-2 leading-[1.4]">{PLACE_LINE[path] ?? guide!.what}</span>
              </Link>
              <span aria-hidden className="absolute inset-0 rounded-[inherit] fx-sheen" />
            </Tilt>
          )))}
        </div>
      </section>

      {/* the closing band (legacy /welcome): the way in, said in the number of answers /start really asks */}
      {!actor && (
        <section className="front-band room-grain grid gap-6 justify-items-start" aria-labelledby="way-in">
          <h2 id="way-in" className="display front-h max-w-[14ch]" style={{ fontSize: "clamp(40px, 6.4vw, 92px)", wordSpacing: 0 }}>Say what you want. Take what you want.</h2>
          <p className="lead text-ink-2 max-w-[46ch]">{cap(count(ANSWERS))} answers and you have a record. After that, every line on it is written by someone you worked with.</p>
          <div className="flex gap-2.5 flex-wrap">
            <ButtonLink href="/join" tone="dark" size="lg">Start with {count(ANSWERS)} answers →</ButtonLink>
            <ButtonLink href="/market" tone="line" size="lg" className="bg-surface">Look around first</ButtonLink>
          </div>
        </section>
      )}

      <footer className="flex items-center justify-between gap-x-6 gap-y-2 flex-wrap border-t border-line pt-5 pb-4 text-[12.5px] text-ink-3">
        <div className="flex gap-4 flex-wrap"><span>Pantara · a market where the record is the product</span><Link href="/promises" className="underline">Terms</Link><Link href="/help" className="underline">Reach a person</Link>{!actor && <Link href="/enter" className="underline">Sign in</Link>}</div>
        {(closed > 0 || p.withRecord > 0) && <span className="font-mono">{[closed > 0 && `${closed.toLocaleString("en-GB")} settled`, p.withRecord > 0 && plural(p.withRecord, "company", "companies") + " with a record"].filter(Boolean).join(" · ")}</span>}
      </footer>
    </div>
  );
}
