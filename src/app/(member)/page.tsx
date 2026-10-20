import { Fragment } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { ButtonLink } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { PRoom, Label, H, Fig, Money, StackBar, Columns, Area, Dial, JobCard, Journey, Empty, compact, STATE_HUE, type Hue } from "@/ui/proto";
import { workFigures, pulse, openNow, lastSettled, FIGURES_SOURCE } from "@/modules/jobs/queries";
import { recordSummary, firstSteps } from "@/modules/records/queries";
import { settledByWeek } from "@/modules/prices/queries";
import { allFields } from "@/modules/companies/queries";
import { guideFor } from "@/modules/assistant/guide";
import { onboardedAt } from "@/modules/accounts/queries";
import { TheClose } from "@/ui/TheClose";
import { Shelf, ShelfArrows } from "@/ui/Shelf";

export const metadata = { title: "Home" };

const hueOf = (r: { hue_solid: string; hue_room: string; hue_deep: string }): Hue => ({ solid: r.hue_solid, room: r.hue_room, deep: r.hue_deep });
const RECORD_HUE: Hue = { solid: "var(--color-verified)", room: "var(--color-verified-room)", deep: "var(--color-verified-deep)" };

/** Every place a member can open, grouped by what they came to do; the line under each is the screen's own guide. */
const PLACES: { group: string; paths: string[] }[] = [
  { group: "Find work", paths: ["/market", "/market/saved", "/directory", "/search"] },
  { group: "Do the work", paths: ["/work", "/jobs/new", "/studio", "/projects"] },
  { group: "Get paid", paths: ["/money", "/premium"] },
  { group: "Talk to people", paths: ["/inbox", "/wire", "/notifications"] },
  { group: "Know the market", paths: ["/prices", "/race", "/network", "/seo", "/assistant"] },
  { group: "Belong somewhere", paths: ["/societies", "/record"] },
  { group: "Run your account", paths: ["/settings", "/help", "/promises"] },
];
const PLACE_HUE = ["var(--color-d-pr)", "var(--color-d-fe)", "var(--color-d-tk)", "var(--color-d-sc)", "var(--color-d-in)", "var(--color-d-gr)", "var(--color-d-cm)"];

/** The prototype's headline: each word rises twelve pixels into place, in CSS, so the served page is already the whole sentence (.rise). */
function Rise({ text, from }: { text: string; from: string }) {
  const at = text.indexOf(from);
  const words = (part: string, start: number, brand: boolean) => part.split(" ").filter(Boolean).map((w, k) => (
    // the space sits between the words, never inside one: an inline-block drops its own trailing space
    <Fragment key={start + k}><span className={brand ? "text-brand" : undefined} style={{ animationDelay: `${(start + k) * 40}ms` }}>{w}</span>{" "}</Fragment>
  ));
  const head = text.slice(0, at).trim().split(" ").length;
  return <>{words(text.slice(0, at), 0, false)}{words(text.slice(at), head, true)}</>;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const shortWeek = (w: string) => `${w.slice(8, 10)}/${w.slice(5, 7)}`;

/** The map of places says what each is for in a breath: the guide's line up to its first stop, the rest is one press away on the place. */
const firstClause = (what: string): string => {
  const m = /^(.{12,}?)[.;:](\s|$)/.exec(what); const c = m ? m[1]! : what.replace(/\.$/, "");
  if (c.length <= 110) return `${c}.`;
  const cut = c.slice(0, 110).lastIndexOf(","); return `${cut > 40 ? c.slice(0, cut) : c.slice(0, 110)}.`;
};

export default async function Home() {
  const actor = await viewer();
  if (!actor) redirect("/welcome");
  if (actor.operator && !actor.companyId) redirect("/ops"); // an operator without a company has nothing on the member home
  const [work, record, p, open, last, fields] = await Promise.all([
    actor.companyId ? workFigures(actor.companyId) : null, // figures only: Home never reads the whole work list (25 F-13)
    actor.companyId ? recordSummary(actor.companyId) : null,
    pulse(actor), openNow(actor, 6), lastSettled(actor, 6), allFields(),
  ]);
  // the settled figure is said in one currency: the member's own when the record holds any, else the one most jobs settled in
  // a company with no jobs and no confirmed work yet gets its first four steps at the top, each ticked from its own row
  const fresh = !!work && work.total === 0 && (!record || record.confirmed === 0);
  const steps = fresh && actor.companyId ? await firstSteps(actor.personId, actor.companyId) : null;
  const onboarded = steps ? !!(await onboardedAt(actor.personId)) : true;
  const solo = actor.companyKind === "individual";
  // a viewer or a restricted company is not offered doors that refuse on the far side; the banner above every page says why (G.md D4, D11)
  const canPost = allowed(actor, "job.post", null);
  const todo = steps ? [
    // the few questions after joining come first: they fill the record and start the social card (client call 2026-10-19, items 16, 24)
    ...(!onboarded && actor.verified ? [{ done: false, what: "Answer three quick questions", why: "What you do, a line about you, and where you are. Two minutes; skip any.", href: "/start", act: "Start" }] : []),
    { done: actor.verified, what: "Confirm your email", why: "Posting and messaging open with the code.", href: "/verify", act: "Enter the code" },
    { done: steps.identity === "passed", what: "Get your identity checked", why: steps.identity === "started" ? "Under review: a person at Pantara checks it and you hear by email." : "Taking work needs it. A person reviews it.", href: "/settings#verification", act: steps.identity === "started" ? "See where it is" : "Start the check" },
    { done: steps.description && steps.location && steps.fields, what: solo ? "Fill in your record" : "Fill in the company's record", why: `Still to add: ${[!steps.description && "a description of a sentence or two", !steps.location && "where you are", !steps.fields && "your fields"].filter(Boolean).join(", ")}. Each adds 5 to the score.`, href: "/settings#company", act: "Fill it in" },
    { done: false, what: "Post or take a first job", why: "Your record starts with the first job both sides tick.", href: canPost.ok ? "/jobs/new" : "/market", act: canPost.ok ? "Post a job" : "Find work", alt: canPost.ok ? { href: "/market", act: "Find work" } : undefined },
  ] : null;
  const settled = p.settled.find((s) => s.currency === actor.settings.currency) ?? p.settled[0] ?? null;
  const otherSettled = p.settled.filter((s) => s !== settled).reduce((t, s) => t + s.n, 0);
  const series = await settledByWeek(26, settled?.currency ?? actor.settings.currency, actor);
  const recordHref = actor.companyHandle ? `/record/${actor.companyHandle}` : "/record";

  // the member's own figures for the line under the buttons
  const held = work?.held ?? 0;
  const overdue = work?.overdue ?? 0;
  const owed = new Map<string, bigint>(Object.entries(work?.owed ?? {}));
  const active = work?.active ?? 0;

  const byField = fields.filter((f) => f.open || (p.byField[f.id] ?? 0) > 0).map((f) => ({ label: f.id, value: p.byField[f.id] ?? 0, hue: f.hue_solid, href: `/market?field=${f.id}` })).sort((a, z) => z.value - a.value);
  const states = Object.keys(STATE_HUE).filter((s) => s !== "draft").map((s) => ({ label: STATE_HUE[s]!.label, value: p.byState[s] ?? 0, hue: STATE_HUE[s]!.solid }));
  const allJobs = states.reduce((t, s) => t + s.value, 0);
  const weeks = series.weeks.map((w) => Number(w.total) / 100);
  const high = series.weeks.reduce((m, w) => (w.total > m ? w.total : m), 0n);
  const places = PLACES.map((g) => ({ ...g, items: g.paths.map((path) => ({ path, g: guideFor(path) })).filter((x) => x.g) }));
  const placeCount = places.reduce((t, g) => t + g.items.length, 0);
  const settledFig = settled ? compact(settled.total, settled.currency, false, true) : null;

  return (
    <div className="grid gap-10 md:gap-14 pt-2 min-w-0">
      {/* The hero room: the promise, the two doors, the member's own line, what the record holds */}
      <PRoom tone="dark" lit>
        <div className="grid gap-8">
          <div className="grid gap-5 max-w-[1180px]">
            <h1 className="display display-tight rise" style={{ fontSize: "clamp(34px, 5.8vw, 80px)" }}>
              <Rise text="Ask for anything. Offer anything back. Money moves when you both say so." from="when" />
            </h1>
            <p className="text-oink-2 text-[15px] md:text-[20px] leading-[1.45] max-w-[54ch]">You name the price. You name the deadline. Nobody else does.</p>
            <div className="flex gap-3 flex-wrap">
              <ButtonLink href="/market">Browse the market</ButtonLink>
              {canPost.ok && <ButtonLink href="/studio" tone="quiet">Describe what you need</ButtonLink>}
            </div>
            {!canPost.ok && actor.companyId && actor.companyState !== "restricted" && <p className="text-[13px] text-oink-2">{canPost.why}</p>}
            {work && (
              <Link href="/work" className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 self-start rounded-full border border-oline px-4 py-2 text-[13px] text-oink-2 hover:text-oink max-w-full">
                <b className="text-oink">{actor.companyName ?? "Your company"}</b>
                {overdue > 0 && <span><b style={{ color: "var(--color-delivered)" }}>{overdue}</b> overdue</span>}
                <span><b className="text-oink">{held}</b> in your hands</span>
                {[...owed].map(([cur, minor]) => <span key={cur}><Money minor={minor} currency={cur} size={13} tone="var(--color-oink)" /> delivered and not yet paid</span>)}
                <span aria-hidden>→</span>
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 border-t border-oline pt-6">
            <Fig value={p.open} label="open jobs you can read" size={40} tone="var(--color-brand)" />
            {settledFig ? <Fig value={settledFig.figure} prefix={settledFig.symbol} unit={settledFig.unit} label="settled, all time" size={40} sub={otherSettled > 0 ? `and ${plural(otherSettled, "job", "jobs")} in other currencies` : undefined} />
              : <Fig value="0" label="settled, all time" size={40} sub="nothing has settled yet" />}
            <Fig value={p.withRecord} label="companies with a record" size={40} />
            <Fig value={p.relationships} label="confirmed working relationships" size={40} />
            <p className="col-span-full text-[11.5px] text-oink-2">{FIGURES_SOURCE}</p>
          </div>
          {todo ? (
            <section className="grid gap-3" aria-labelledby="first-h">
              <Label><span id="first-h">Do these first · {todo.filter((t) => t.done).length} of {todo.length} done</span></Label>
              <ol className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {todo.map((t, i) => (
                  <li key={t.what} className="rounded-[20px] border border-oline p-4 grid gap-2 content-start min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span aria-hidden className={`w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold shrink-0 ${t.done ? "bg-brand text-ink" : "border border-oline text-oink"}`}>{t.done ? "✓" : i + 1}</span>
                      <span className={`font-display font-[800] text-[16px] tracking-[-0.02em] leading-[1.15] ${t.done ? "text-oink-2 line-through" : "text-oink"}`}><span className="sr-only">{t.done ? "Done: " : "To do: "}</span>{t.what}</span>
                    </div>
                    {!t.done && <p className="text-[12.5px] text-oink-2 leading-[1.4]">{t.why}</p>}
                    {!t.done && <div className="flex gap-3 flex-wrap text-[13px] font-semibold" role="group" aria-label={t.what}><Link href={t.href} className="text-brand underline">{t.act}</Link>{t.alt && <Link href={t.alt.href} className="text-brand underline">{t.alt.act}</Link>}</div>}
                  </li>
                ))}
              </ol>
            </section>
          ) : last.length > 0 && (
            <TheClose rows={last.map((j) => ({ code: j.code, title: j.title, hue: j.hue_room /* the field's light tint reads on the dark room; its solid does not */, price: j.price.toString(), currency: j.currency,
              paid: j.state === "paid", hoursToTick: j.hoursToTick, holder: { name: j.holder_name, handle: j.holder_handle }, poster: { name: j.poster_name, handle: j.poster_handle } }))} />
          )}
        </div>
      </PRoom>

      {/* Waiting on you: the member's moves, soonest deadline first */}
      <section className="grid gap-5">
        <H sub={work && work.toMove > 0 ? `${work.ready} of the ${active} on your list need your move${work.toMove > work.ready ? "; the rest wait on the poster's funding" : ""}. Soonest deadline first.` : "Jobs you hold and jobs you posted, soonest deadline first."}
          right={<><ButtonLink href="/work" tone="quiet" size="sm">Open My Work</ButtonLink>{work && work.moves.length > 3 && <ShelfArrows target="shelf-waiting" label="Waiting on you" />}</>}>Waiting on you</H>
        {!work || work.toMove === 0 ? <EmptyState title="Nothing yet" what="Jobs you hold and jobs you posted will show here, soonest deadline first, once you have some." next={{ label: "Open the market", href: "/market" }} /> : (
          <Shelf id="shelf-waiting">
            {work.moves.map((j) => (
              <JobCard key={j.id} code={j.code} title={j.title} state={j.state} field={{ id: j.field_id, name: j.field_name, hue: hueOf(j) }} price={j.price} currency={j.currency}
                deadline={j.deadline} from={j.accepted_at ?? j.posted_at} href={`/jobs/${j.code}`} move={j.fundWait ? undefined : j.move} waiting={j.fundWait}
                by={j.mine ? j.poster_name : j.holder_name ?? undefined} byHref={(j.mine ? j.poster_handle : j.holder_handle) ? `/record/${j.mine ? j.poster_handle : j.holder_handle}` : undefined} />
            ))}
          </Shelf>
        )}
        {work && work.toMove > work.moves.length && <Link className="underline text-[13.5px]" href="/work">and {work.toMove - work.moves.length} more on your work list</Link>}
      </section>

      {/* How a job travels, with how many are in each room now */}
      <section className="grid gap-5">
        <H>How a job travels</H>
        <Journey counts={p.byState} hrefFor={(s) => `/market?state=${s}`} />
      </section>

      {/* Open right now: open jobs, the most looked at this week first */}
      <section className="grid gap-5">
        <H sub="Most looked at this week." right={<><ButtonLink href="/market" tone="quiet" size="sm">See all {p.open}</ButtonLink>{open.length > 3 && <ShelfArrows target="shelf-open" label="Open right now" />}</>}>Open right now</H>
        {open.length === 0 ? <Empty title="Nothing is open right now">When a company posts a job you may see, it shows here first.</Empty> : (
          <Shelf id="shelf-open">
            {open.map((j) => (
              <JobCard key={j.id} code={j.code} title={j.title} state={j.state} field={{ id: j.field_id, name: j.field_name, hue: hueOf(j) }} price={j.price} currency={j.currency}
                deadline={j.deadline} from={j.posted_at} href={`/jobs/${j.code}`} note={j.looks > 0 ? `${plural(j.looks, "company", "companies")} looked this week` : "No looks this week"}
                by={j.poster_name} byHref={`/record/${j.poster_handle}`} />
            ))}
          </Shelf>
        )}
      </section>

      {/* The market, your standing, every job */}
      <div className="grid md:grid-cols-[1.4fr_1fr] gap-4 items-start">
        <PRoom className="grid gap-6 min-w-0">
          <H level={3}>The market, over six months</H>
          {series.settledWeeks < 3 ? (
            <Empty title="Too few to say">{series.settledWeeks === 0 ? `Nothing settled in ${series.currency} in the last six months.` : `Only ${plural(series.settledWeeks, "week", "weeks")} in the last six months had settled work in ${series.currency}.`}</Empty>
          ) : (
            <Area points={weeks} height={110} note={<><span>{shortWeek(series.weeks[0]!.week)}</span><span>weekly, settled in {series.currency} · high <Money minor={high} currency={series.currency} size={11} weight={500} /></span><span>{shortWeek(series.weeks[series.weeks.length - 1]!.week)}</span></>} />
          )}
          <div className="grid gap-2">
            <Label>Open work by field</Label>
            {byField.length === 0 ? <Empty title="No open work in any field" /> : <div className="overflow-hidden"><Columns items={byField} height={80} /></div>}
          </div>
        </PRoom>
        <div className="grid gap-4 min-w-0">
          <PRoom tone="hue" hue={RECORD_HUE} className="grid gap-4 justify-items-center text-center">
            <Label>Your standing</Label>
            {!record || record.confirmed === 0 ? (
              <div className="grid gap-2 max-w-[36ch]">
                <div className="font-display font-[800] text-[20px] tracking-[-0.02em]">A record starts empty</div>
                <p className="text-[13px]">Every line on it is written by a counterparty who confirmed your work. You cannot write a word of it.</p>
              </div>
            ) : (
              <>
                <Dial value={record.score} max={100} size={130} hue="var(--color-verified-deep)" sub="out of 100" />
                <div className="grid grid-cols-3 gap-4 w-full">
                  <Fig value={record.confirmed} label="delivered" size={22} tone="var(--color-verified-deep)" />
                  <Fig value={record.counterparties} label={record.counterparties === 1 ? "company confirmed your work" : "companies confirmed your work"} size={22} tone="var(--color-verified-deep)" />
                  <Fig value={record.failed} label="failed" size={22} tone="var(--color-verified-deep)" />
                </div>
              </>
            )}
            <ButtonLink href={recordHref} tone="line" size="sm">Open your record</ButtonLink>
          </PRoom>
          <PRoom className="grid gap-3">
            <H level={3} sub={`${allJobs.toLocaleString("en-GB")} jobs, in all ${states.length} states a job can be in.`}>Every job on Pantara</H>
            {allJobs === 0 ? <Empty title="No jobs yet" /> : <StackBar parts={states} total={allJobs} />}
          </PRoom>
        </div>
      </div>

      {/* Every place, with what each one is for */}
      <section className="grid gap-5">
        <H sub={`${placeCount} places, and what each one is for.`}>Every place in Pantara</H>
        <div className="grid gap-5">
          {places.map((g, gi) => g.items.length > 0 && (
            <div key={g.group} className="grid gap-2">
              <Label>{g.group}</Label>
              <div className="grid md:grid-cols-4 gap-x-6 gap-y-3">
                {g.items.map(({ path, g: guide }) => (
                  <Link key={path} href={path === "/record" ? recordHref : path} className="grid gap-0.5 content-start pl-3 min-w-0 hover:opacity-80" style={{ boxShadow: `inset 3px 0 0 ${PLACE_HUE[gi % PLACE_HUE.length]}` }}>
                    <b className="text-[13.5px]">{guide!.name}</b>{/* content-start: a row stretched to its tallest card no longer spread the title from its line (26 V-37) */}
                    <span className="text-[12.5px] text-ink-2 leading-[1.35]">{firstClause(guide!.what)}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
