// The front door, as pantara1's /welcome (legacy/src/app/welcome/page.tsx): the canvas, what settled lately, the fields and the one
// that is busiest, how a job travels, every place, and the way in. Every figure is the real record and is shown only when it is not
// empty; nothing here is a demonstration row.
import Link from "next/link";
import { ButtonLink } from "@/ui/prim";
import { PRoom, Label, Money, stateHue, compact, JOURNEY } from "@/ui/proto";
import { Canvas } from "@/ui/Canvas";
import { fieldCatalogue, jobTypesByField } from "@/modules/public/queries";
import { pulse, lastSettled, FIGURES_SOURCE } from "@/modules/jobs/queries";
import { guideFor } from "@/modules/assistant/guide";
import { PLACES, PLACE_HUE, PLACE_INK } from "@/modules/assistant/places";
import { viewer } from "@/core/session";

export const metadata = { title: "Welcome", description: "Meet Pantara: ask anyone for anything, do anything for anyone. Everyone sees how it went, because both sides have to say so.", openGraph: { title: "Welcome · Pantara", description: "Meet Pantara: ask anyone for anything, do anything for anyone. Everyone sees how it went, because both sides have to say so.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "twenty-one", "twenty-two", "twenty-three", "twenty-four", "twenty-five"];
const count = (n: number) => WORDS[n] ?? String(n);
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const firstClause = (s: string) => s.split(/[:;(]/)[0]!.trim().replace(/[.,]$/, "");
const ago = (d: Date | string | null) => { if (!d) return ""; const h = (Date.now() - new Date(d).getTime()) / 3600_000; return h < 1 ? "now" : h < 24 ? `${Math.round(h)}h` : `${Math.round(h / 24)}d`; };

export default async function Welcome() {
  const actor = await viewer();
  const [fields, types, p, settledRows] = await Promise.all([fieldCatalogue(), jobTypesByField(), pulse(actor), lastSettled(actor, 14, true)]);
  const paid = p.settled[0];
  const closed = (p.byState.paid ?? 0) + (p.byState.confirmed ?? 0);
  const withWork = fields.filter((f) => f.open && (p.byField[f.id] ?? 0) > 0).length;
  const busiest = fields.filter((f) => f.open).map((f) => ({ f, n: p.byField[f.id] ?? 0 })).sort((a, z) => z.n - a.n)[0];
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
  // a settled job's bar is as wide as what it settled for, within its own set
  const prices = settledRows.map((r) => Number(r.price));
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const width = (v: number) => (hi === lo ? 170 : Math.round(130 + ((Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * 170));
  const doors = (<>
    <ButtonLink href={actor ? "/jobs/new" : "/join"} size="lg">{actor ? "Post a job →" : "Get started →"}</ButtonLink>
    <ButtonLink href="/market" tone="line" size="lg" className="bg-surface">Look around first</ButtonLink>
  </>);
  return (
    <div className="grid gap-16 md:gap-[96px] pt-2">
      <div className="grid gap-2">
        <Canvas fields={fields.map((f) => ({ id: f.id, name: f.name, n: p.byField[f.id] ?? 0, open: f.open, hue: f.hue_solid }))}
          lede="Ask anyone for anything. Do anything for anyone. Everyone sees how it went, because both sides have to say so." doors={doors} figures={figures} />
        {figures.length > 0 ? <p className="text-[11.5px] text-ink-3 max-w-[70ch] px-[6.5%] max-[900px]:px-0">{FIGURES_SOURCE}{actor ? "" : " Members also see members-only jobs."}</p>
          : <p className="text-[13.5px] text-ink-2 px-[6.5%] max-[900px]:px-0">Nothing has settled here yet, so there are no figures to show. The first jobs set them.</p>}
        {!actor && <p className="text-[13px] text-ink-2 max-w-[calc(60ch+13%)] px-[6.5%] max-[900px]:px-0">Joining takes a minute. The emailed code lets you post and message; taking work also needs an identity check, which a person reviews.</p>}
      </div>

      {/* what settled lately: each bar as wide as what it settled for, in its field's colour (legacy SettledStrip) */}
      {settledRows.length > 0 && (
        <section className="grid gap-5" aria-labelledby="settled-h">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <h2 id="settled-h" className="display" style={{ fontSize: "clamp(22px, 2.6vw, 32px)", wordSpacing: 0 }}>{closed.toLocaleString("en-GB")} closed, {p.open.toLocaleString("en-GB")} open right now</h2>
            <p className="text-[13px] text-ink-2 max-w-[36ch]">Every bar is a job that closed, as wide as it settled for, in its field&apos;s colour.</p>
          </div>
          <div className={`settled-strip ${settledRows.length > 6 ? "settled-run" : ""}`}>
            <ol className="settled-track">
              {[...settledRows, ...(settledRows.length > 6 ? settledRows : [])].map((r, i) => (
                <li key={`${r.id}-${i}`} aria-hidden={i >= settledRows.length || undefined}>
                  <Link href={`/jobs/${r.code}`} tabIndex={i >= settledRows.length ? -1 : undefined} className="grid gap-1.5 rounded-[12px] px-2.5 py-2 hover:brightness-[1.03]" style={{ width: width(Number(r.price)), background: r.hue_room, color: r.hue_deep }}>
                    <span aria-hidden className="h-[4px] rounded-full" style={{ background: r.hue_solid }} />
                    <span className="flex items-baseline gap-1.5 min-w-0 text-[12px] whitespace-nowrap"><Money minor={r.price} currency={r.currency} size={13} weight={800} className="font-mono shrink-0" /><span className="truncate min-w-0">{r.field_name}{ago(r.paid_at ?? r.confirmed_at) && ` · ${ago(r.paid_at ?? r.confirmed_at)}`}</span></span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
          {p.open > 0 && <Link href="/market" className="text-[13px] font-semibold">All {p.open} open jobs <span aria-hidden>→</span></Link>}
        </section>
      )}

      <section className="grid gap-6" aria-labelledby="fields">
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <h2 id="fields" className="display max-w-[15ch]" style={{ fontSize: "clamp(34px, 4.6vw, 58px)", wordSpacing: 0 }}>{cap(count(fields.length))} fields.{withWork > 0 && <><br />{cap(count(withWork))} {withWork === 1 ? "has" : "have"} work in {withWork === 1 ? "it" : "them"} today</>}</h2>
          {/* what a field is (client call 2026-10-19, item 2: "are these the brick types?"): a family of work, made of the kinds of job posted in it */}
          <p className="text-[13px] text-ink-2 max-w-[46ch]">A field is a family of work, and every colour in Pantara is one. Each is made of the kinds of job you can post in it, the bricks a bigger piece of work is cut into. Open one and you are in its market.</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5" role="group" aria-label="Fields">
          {fields.map((f, i) => {
            const n = p.byField[f.id] ?? 0; const kinds = types[f.id] ?? [];
            const body = (<>
              <span className="font-mono text-[11px] font-bold">{String(i + 1).padStart(2, "0")}</span>
              <span className="display text-[20px] leading-[1.05] mt-auto" style={{ wordSpacing: 0 }}>{f.name}</span>
              {kinds.length > 0 && <span className="text-[11.5px] leading-[1.35]">{kinds.length} kind{kinds.length === 1 ? "" : "s"} of job: {kinds.slice(0, 2).join(" · ")}{kinds.length > 2 ? "…" : ""}</span>}
              <span className="text-[12px] font-semibold">{!f.open ? "Not open for posting yet" : n > 0 ? `${n} open` : <>Nothing open here yet<br /><span className="font-normal">Be the first to post one →</span></>}</span>
            </>);
            const look = { background: f.hue_room, color: f.hue_deep };
            const cls = "rounded-[20px] p-4 grid gap-1.5 content-start min-h-[148px]";
            // a field not open yet has no market to open: it is shown, and said, but is not a link
            return f.open
              ? <Link key={f.id} href={n > 0 ? `/market?field=${f.id}` : `/jobs/new?field=${f.id}`} title={f.gloss ?? undefined} className={`${cls} hoverable`} style={look}>{body}</Link>
              : <div key={f.id} title={f.gloss ?? undefined} className={`${cls} border border-dashed`} style={{ ...look, borderColor: f.hue_deep }}>{body}</div>;
          })}
        </div>
        {busiest && busiest.n > 0 && p.open > 0 && (
          <Link href={`/market?field=${busiest.f.id}`} className="flex items-center justify-between gap-4 flex-wrap rounded-full bg-ink text-paper px-6 py-3 text-[13.5px]">
            <span>You are now entering <b>( {busiest.f.name} )</b>: {busiest.n} of the {p.open} jobs open right now {busiest.n === 1 ? "is" : "are"} in it, more than any other field</span>
            <span aria-hidden>→</span>
          </Link>
        )}
      </section>

      <PRoom tone="dark" className="grid gap-5">
        <Label>One job, end to end</Label>
        <ol className="loop grid gap-3" style={{ gridTemplateColumns: `repeat(${JOURNEY.length}, minmax(0, 1fr))` }}>
          {JOURNEY.map((j, i) => { const h = stateHue(j.state); return (
            <li key={j.state} className="arrive rounded-[20px] p-4 grid gap-1.5 content-start" style={{ background: "var(--color-brand-deep2)", "--delay": `${i * 70}ms` } as React.CSSProperties}>
              <span className="flex items-center gap-2"><span aria-hidden className="w-[3px] h-[12px] rounded-[2px]" style={{ background: h.solid }} /><span className="font-mono text-[11px] text-oink-2">{i + 1}</span></span>
              <span className="text-[17.5px] font-bold tracking-[-0.022em]">{h.label}</span>
              <span className="text-[13px] text-oink-2 leading-[1.4]">{j.who}</span>
            </li>
          ); })}
        </ol>
        <p className="text-[13px] text-oink-2 max-w-[70ch]">Where the poster chooses a hold, the money waits in it while the work is done and moves when both sides tick it. A dispute freezes it until a person decides.</p>
      </PRoom>

      {/* every place, as the prototype's front door lists them: what each one is for, in its group's colour */}
      <section className="grid gap-6" aria-labelledby="places-h">
        <h2 id="places-h" className="display" style={{ fontSize: "clamp(30px, 4.4vw, 62px)", wordSpacing: 0 }}>{cap(count(placeCount))} places.<br />Walk into any of them.</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-5">
          {places.flatMap((g, gi) => g.items.map(({ path, g: guide }) => (
            <Link key={path} href={path} className="grid gap-1 content-start pl-3 min-w-0 hover:opacity-80" style={{ boxShadow: `inset 3px 0 0 ${PLACE_HUE[gi % PLACE_HUE.length]}` }}>
              <b className="text-[19px] font-[650] tracking-[-0.02em] leading-tight" style={{ color: PLACE_INK[gi % PLACE_INK.length] }}>{guide!.name}</b>
              <span className="text-[13px] text-ink-2 leading-[1.4]">{firstClause(guide!.what)}</span>
            </Link>
          )))}
        </div>
      </section>

      {!actor && (
        <section className="grid gap-6 justify-items-start" aria-labelledby="way-in">
          <h2 id="way-in" className="display max-w-[14ch]" style={{ fontSize: "clamp(40px, 6.4vw, 92px)", wordSpacing: 0 }}>Say what you want. Take what you want.</h2>
          <p className="text-[16px] text-ink-2 max-w-[52ch]">Join in a minute and answer three quick questions. After that, every line on your record is written by someone you worked with.</p>
          <div className="flex gap-2.5 flex-wrap">
            <ButtonLink href="/join" tone="dark" size="lg">Get started →</ButtonLink>
            <ButtonLink href="/market" tone="line" size="lg">Look around first</ButtonLink>
          </div>
        </section>
      )}

      <footer className="flex items-center justify-between gap-4 flex-wrap border-t border-line pt-5 pb-4">
        <div className="text-[12.5px] text-ink-3 flex gap-4 flex-wrap"><span>Pantara · a market where the record is the product</span><Link href="/promises" className="underline">Terms</Link><Link href="/help" className="underline">Reach a person</Link></div>
        {!actor && <p className="text-[13.5px] text-ink-2">Already a member? <Link href="/enter" className="font-semibold text-ink underline">Sign in</Link></p>}
      </footer>
    </div>
  );
}
