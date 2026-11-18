import { Fragment } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { ButtonLink } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { PRoom, Label, H, Fig, Money, StackBar, Columns, Area, Dial, Journey, Empty, Tile, TileClock, StateMark, FieldMark, stateHue, compact, STATE_HUE, type Hue } from "@/ui/proto";
import { workFigures, pulse, openNow, lastSettled, viewerPlan, FIGURES_SOURCE, MARKET_STATES } from "@/modules/jobs/queries";
import { marketCount, demoShown } from "@/modules/jobs/market-queries";
import { demoShownLine } from "@/core/settled";
import { recordSummary, firstSteps } from "@/modules/records/queries";
import { settledByWeek } from "@/modules/prices/queries";
import { allFields } from "@/modules/companies/queries";
import { guideFor } from "@/modules/assistant/guide";
import { PLACES, PLACE_HUE, PLACE_INK, PLACE_LINE } from "@/modules/assistant/places";
import { onboardedAt } from "@/modules/accounts/queries";
import { TheClose } from "@/ui/TheClose";
import { Shelf, ShelfArrows } from "@/ui/Shelf";
import { cookies } from "next/headers";
import { stepsOf } from "@/modules/search/nav-queries";
import { lockedPlaces, lockOf, nextStep, NAV_COOKIE } from "@/modules/search/unlock";
import { GettingAround } from "@/modules/search/ui/GettingAround";
import { Lock } from "@/ui/RailNav";
import { NightRoom } from "@/ui/NightRoom";

export const metadata = { title: "Home" };

const hueOf = (r: { hue_solid: string; hue_room: string; hue_deep: string }): Hue => ({ solid: r.hue_solid, room: r.hue_room, deep: r.hue_deep });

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

export default async function Home() {
  const actor = await viewer();
  if (!actor) redirect("/welcome");
  if (actor.operator && !actor.companyId) redirect("/ops"); // an operator without a company has nothing on the member home
  if (!actor.companyId && actor.verified && !(await onboardedAt(actor.personId))) redirect("/start"); // "who" not answered yet (Kirill 2026-10-21, stage 3)
  const [work, record, p, open, last, fields, listed, demo, plan, navSteps, jar] = await Promise.all([
    actor.companyId ? workFigures(actor.companyId) : null, // figures only: Home never reads the whole work list (25 F-13)
    actor.companyId ? recordSummary(actor.companyId) : null,
    pulse(actor), openNow(actor, 6), lastSettled(actor, 6), allFields(),
    marketCount({}, actor), // what "See all" opens: the Market's own list, demonstration rows and all
    demoShown(actor), // the demo rows drawn here and counted in no figure (core/settled countsFor)
    viewerPlan(actor.companyId),
    actor.companyId ? stepsOf(actor.companyId) : null, // the places that open one after another, as the rail draws them (search/unlock)
    cookies(),
  ]);
  const showAll = jar.get(NAV_COOKIE)?.value === "all";
  const locked = lockedPlaces(navSteps, { showAll, operator: !!actor.operator });
  const gettingAround = !!navSteps && !actor.operator && !showAll; // the card shows its steps (search/ui/GettingAround)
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
    ...(!onboarded && actor.verified ? [{ done: false, what: "Finish getting started", why: "What brings you, you or a company, your sectors and what is worth your time; then what we have for you. Skip any.", href: "/start", act: "Start" }] : []),
    { done: actor.verified, what: "Confirm your email", why: "Posting and messaging open with the code.", href: "/verify", act: "Enter the code" },
    { done: steps.identity === "passed", what: "Get your identity checked", why: steps.identity === "started" ? "Under review: a person at Pantara checks it and you hear by email." : "Taking work needs it. A person reviews it.", href: "/settings#verification", act: steps.identity === "started" ? "See where it is" : "Start the check" },
    { done: steps.description && steps.location && steps.fields, what: solo ? "Fill in your record" : "Fill in the company's record", why: `Still to add: ${[!steps.description && "a description of a sentence or two", !steps.location && "where you are", !steps.fields && "your fields"].filter(Boolean).join(", ")}. Each adds 5 to the score.`, href: "/settings#company", act: "Fill it in" },
    { done: false, what: "Post or take a first job", why: "Your record starts with the first job both sides tick.", href: canPost.ok ? "/jobs/new" : "/market", act: canPost.ok ? "Post a job" : "Find work", alt: canPost.ok ? { href: "/market", act: "Find work" } : undefined },
  ].filter((t) => !(gettingAround && t.what === "Post or take a first job")) : null; // the Getting around card below carries the first job, with what it opens
  const settled = p.settled.find((s) => s.currency === actor.settings.currency) ?? p.settled[0] ?? null;
  const otherSettled = p.settled.filter((s) => s !== settled).reduce((t, s) => t + s.n, 0);
  const series = await settledByWeek(26, settled?.currency ?? actor.settings.currency, actor);
  const recordHref = actor.companyHandle ? `/record/${actor.companyHandle}` : "/record";

  // the member's own figures for the line under the buttons
  const held = work?.held ?? 0;
  const overdue = work?.overdue ?? 0;
  const owed = new Map<string, bigint>(Object.entries(work?.owed ?? {}));
  const active = work?.active ?? 0;
  const shelf = work ? [...work.moves, ...work.waiting] : [];

  const byField = fields.filter((f) => f.open || (p.byField[f.id] ?? 0) > 0).map((f) => ({ label: f.id, value: p.byField[f.id] ?? 0, hue: f.hue_solid, href: `/market?field=${f.id}` })).sort((a, z) => z.value - a.value);
  // the nine states past a draft (db/migrations/0002 jobs.state); the six the Market lists are doors to it
  const states = Object.keys(STATE_HUE).filter((s) => s !== "draft").map((s) => ({ label: STATE_HUE[s]!.label, value: p.byState[s] ?? 0, hue: STATE_HUE[s]!.solid, href: MARKET_STATES.has(s) ? `/market?state=${s}` : undefined }));
  const allJobs = states.reduce((t, s) => t + s.value, 0);
  const weeks = series.weeks.map((w) => (w.n > 0 ? Number(w.total) / 100 : null)); // a week that settled nothing breaks the line; it is not a zero
  const filled = series.weeks.filter((w) => w.n > 0);
  const high = filled.reduce((m, w) => (w.total > m ? w.total : m), 0n);
  const low = filled.reduce<bigint | null>((m, w) => (m === null || w.total < m ? w.total : m), null);
  const gaps = series.weeks.length - filled.length;
  const places = PLACES.map((g) => ({ ...g, items: g.paths.map((path) => ({ path, g: guideFor(path) })).filter((x) => x.g) }));
  const openDemo = open.filter((j) => j.demo).length; const lastDemo = last.filter((j) => j.demo).length;
  const placeCount = places.reduce((t, g) => t + g.items.length, 0);
  const settledFig = settled ? compact(settled.total, settled.currency, false, true) : null;

  return (
    <div className="grid gap-10 md:gap-[72px] pt-2 min-w-0">
      <NightRoom />{/* Home joins the night rooms (2026-11-18), as the Market, the job page, Money, Projects and the Inbox are */}
      {/* The hero room, kept short so the member's own work sits in the first screen: the promise, the two doors, the member's own line */}
      <PRoom tone="dark" lit flush className="px-6 py-7 md:px-10 md:py-9">
        <div className="grid gap-6">
          <div className="grid gap-4 max-w-[1180px]">
            <h1 className="display display-tight rise" style={{ fontSize: "clamp(28px, 4.2vw, 56px)" }}>
              <Rise text="Ask for anything. Offer anything back. Money moves when you both say so." from="when" />
            </h1>
            {/* the hero's parts come in one after another, as the prototype's Reveal does it: travel only, nothing hidden at rest */}
            <p className="arrive text-oink-2 text-[15px] md:text-[17.5px] leading-[1.45] max-w-[54ch]" style={{ "--delay": "60ms" } as React.CSSProperties}>You name the price. You name the deadline. Nobody else does.</p>
            <div className="arrive flex gap-3 flex-wrap" style={{ "--delay": "120ms" } as React.CSSProperties}>
              <ButtonLink href="/market" size="lg">Browse the market</ButtonLink>
              {canPost.ok && <ButtonLink href="/studio?new=1" tone="quiet" size="lg">Describe what you need</ButtonLink>}
            </div>
            {!canPost.ok && actor.companyId && actor.companyState !== "restricted" && <p className="text-[13px] text-oink-2">{canPost.why}</p>}
            {work && (
              // the prototype's line (.idx-yours): a pill as wide as what it says, the one thing going wrong in a colour of its own
              <Link href="/work" className="idx-yours arrive justify-self-start max-w-full" style={{ "--delay": "180ms" } as React.CSSProperties}>
                <b>{actor.companyName ?? "Your company"}</b>
                {overdue > 0 && <em>{overdue} overdue</em>}
                <span>{held} in your hands</span>
                {[...owed].map(([cur, minor]) => <span key={cur}><Money minor={minor} currency={cur} size={13} tone="var(--color-oink)" /> delivered and not yet paid</span>)}
                <i aria-hidden className="hidden sm:inline">→</i>{/* on a phone the line wraps and the arrow sat alone on a row */}
              </Link>
            )}
          </div>
          <div className="arrive grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-[26px] border-t border-oline pt-5" style={{ "--delay": "220ms" } as React.CSSProperties}>
            <Fig value={p.open} label={p.open === 1 ? "open job you can read" : "open jobs you can read"} size={34} tone="var(--color-brand)" sub={demo.open > 0 ? `and ${plural(demo.open, "demonstration row", "demonstration rows")}, not counted` : undefined} />
            {settledFig ? <Fig value={settledFig.figure} prefix={settledFig.symbol} unit={settledFig.unit} label="settled, all time" size={34} money={{ minor: settled!.total, currency: settled!.currency }} sub={otherSettled > 0 ? `and ${plural(otherSettled, "job", "jobs")} in other currencies` : undefined} />
              : <Fig value="0" label="settled, all time" size={34} sub="nothing has settled yet" />}
            <Fig value={p.withRecord} label="companies with a record" size={34} />
            <Fig value={p.relationships} label="confirmed working relationships" size={34} />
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
            <div className="grid gap-2">
              <TheClose rows={last.map((j) => ({ code: j.code, title: j.title, hue: j.hue_room /* the field's light tint reads on the dark room; its solid does not */, price: j.price.toString(), currency: j.currency,
                paid: j.state === "paid", hoursToTick: j.hoursToTick, holder: { name: j.holder_name, handle: j.holder_handle }, poster: { name: j.poster_name, handle: j.poster_handle } }))} />
              {lastDemo > 0 && <p className="text-[11.5px] text-oink-2">{lastDemo === last.length ? "Each of these is a demonstration row, not counted in the figures above." : `${lastDemo} of these ${last.length} are demonstration rows, not counted in the figures above.`}</p>}
            </div>
          )}
        </div>
      </PRoom>

      {/* a new company: the three steps that open the rest of Pantara, the next one with its doors (search/unlock) */}
      {/* only while there is a step left: an empty wrapper took a whole gap of the page's grid */}
      {navSteps && !actor.operator && nextStep(navSteps) && <div className="arrive" style={{ "--delay": "40ms" } as React.CSSProperties}><GettingAround steps={navSteps} showAll={showAll} canPost={canPost.ok} /></div>}

      {/* Waiting on you first: the one list a member came back for, their own moves, soonest deadline first */}
      <section className="arrive grid gap-5" style={{ "--delay": "80ms" } as React.CSSProperties}>
        <H sub={work && work.toMove > 0 ? `${work.ready} of the ${active} on your list ${work.ready === 1 ? "needs" : "need"} your move${work.toMove > work.ready ? "; the rest wait on the poster's funding" : ""}. ${work.waiting.length > 0 ? "Your moves first, then what waits on the other side, soonest deadline first." : "Soonest deadline first."}`
          : work && work.waiting.length > 0 ? "Nothing needs your move. These wait on the other side, soonest deadline first." : "Jobs you hold and jobs you posted, soonest deadline first."}
          right={<><ButtonLink href="/work" tone="quiet" size="sm">Open My Work</ButtonLink>{shelf.length > 1 && <ShelfArrows target="shelf-waiting" label="Waiting on you" />}</>}>Waiting on you</H>
        {!work || shelf.length === 0 ? <EmptyState title="Nothing yet" what="Jobs you hold and jobs you posted will show here, soonest deadline first, once you have some." next={{ label: "Open the market", href: "/market" }} /> : (
          <Shelf id="shelf-waiting" tiles>
            {/* the prototype's tiles, in the field's colour: the clock where there is a deadline, and the move the member owes under it */}
            {/* the moves first; then, as the prototype fills its shelf, what is in play and waits on the other side, saying on whom */}
            {shelf.map((j) => (
              <Tile key={j.id} href={`/jobs/${j.code}`} hue={hueOf(j)} title={j.title} mark={<StateMark state={j.state} size="sm" className="shrink-0" />}
                figure={j.deadline && j.state !== "disputed" ? <TileClock from={j.accepted_at ?? j.posted_at} to={j.deadline} hue={stateHue(j.state).solid} /> : <Money minor={j.price} currency={j.currency} size={22} weight={800} className="font-display" />}
                sub={j.fundWait ? `Waiting for ${j.fundWait}` : j.move ? <b>Your move: {j.move}</b> : j.waitsOn ? `Waiting on ${j.waitsOn}` : (j.mine ? j.poster_name : j.holder_name) ?? undefined} />
            ))}
          </Shelf>
        )}
        {work && work.toMove + work.uncounted > work.moves.length && <Link className="underline text-[13.5px]" href="/work">and {work.toMove + work.uncounted - work.moves.length} more on your work list</Link>}
        {work && work.uncounted > 0 && <p className="text-[12.5px] text-ink-3">{demoShownLine(work.uncounted)}</p>}
      </section>

      {/* Open right now: open jobs, the most looked at this week first */}
      <section className="arrive grid gap-5" style={{ "--delay": "140ms" } as React.CSSProperties}>
        <H sub={openDemo > 0 ? `Most looked at this week. ${openDemo === open.length ? "All" : openDemo} of these are demonstration rows, not counted in the figures.` : "Most looked at this week."}
          right={<><ButtonLink href="/market" tone="quiet" size="sm">{listed > 0 ? `See all ${listed}` : "Open the market"}</ButtonLink>{open.length > 1 && <ShelfArrows target="shelf-open" label="Open right now" />}</>}>Open right now</H>
        {open.length === 0 ? <Empty title="Nothing is open right now">When a company posts a job you may see, it shows here first.</Empty> : (
          <Shelf id="shelf-open" tiles>
            {open.map((j) => (
              <Tile key={j.id} href={`/jobs/${j.code}`} hue={hueOf(j)} title={j.title} mark={<FieldMark id={j.field_id} hue={hueOf(j)} size={26} />}
                figure={<Money minor={j.price} currency={j.currency} size={32} weight={800} className="font-display leading-none" />}
                sub={[j.field_name, plan?.features.look_counts && j.looks > 0 && `${plural(j.looks, "look", "looks")} this week`, j.poster_name, j.demo && "demo"].filter(Boolean).join(" · ")} />
            ))}
          </Shelf>
        )}
      </section>

      {/* How a job travels: the five rooms a job walks through, each a door to the jobs in it now */}
      <section className="arrive grid gap-5" style={{ "--delay": "200ms" } as React.CSSProperties}>
        <H sub="Every job walks these five rooms, in this order. Press one to see the jobs in it now.">How a job travels</H>
        <Journey counts={p.byState} hrefFor={(s) => `/market?state=${s}`} />
        {demo.all > 0 && <p className="text-[12.5px] text-ink-3">Real jobs only; {plural(demo.all, "demonstration row is", "demonstration rows are")} not counted here.</p>}
      </section>

      {/* The market, your standing, every job */}
      <div className="arrive grid md:grid-cols-[1.4fr_1fr] gap-4 items-start" style={{ "--delay": "240ms" } as React.CSSProperties}>
        <PRoom className="grid gap-6 min-w-0">
          <H level={3}>The market, over six months</H>
          {series.settledWeeks < 3 ? (
            <Empty title="Too few to say">{series.settledWeeks === 0 ? `Nothing settled in ${series.currency} in the last six months.` : `Only ${plural(series.settledWeeks, "week", "weeks")} in the last six months had settled work in ${series.currency}.`}</Empty>
          ) : (
            // the prototype's scale at rest: the real low and high, and the empty weeks counted in words (legacy draw.tsx Area)
            <Area points={weeks} height={110} note={<>
              <span>{shortWeek(series.weeks[0]!.week)}{low !== null && <> · low <Money minor={low} currency={series.currency} size={11} weight={500} /></>}</span>
              {gaps > 0 && <span className="font-sans">{plural(gaps, "week", "weeks")} settled nothing; the line breaks there rather than drawing a zero</span>}
              <span>high <Money minor={high} currency={series.currency} size={11} weight={500} /> · {shortWeek(series.weeks[series.weeks.length - 1]!.week)}</span>
            </>} />
          )}
          <div className="grid gap-2">
            <Label>Open work by field</Label>
            {byField.every((f) => f.value === 0) ? <p className="text-[13px] text-ink-2">Nothing real is open in any field right now{demo.open > 0 ? "; the jobs above are demonstration rows" : ""}.</p> : <div className="overflow-hidden"><Columns items={byField.filter((f) => f.value > 0)} height={92} /></div>}
          </div>
        </PRoom>
        <div className="grid gap-4 min-w-0">
          <PRoom className="grid gap-4 justify-items-center text-center" style={{ boxShadow: "inset 0 3px 0 var(--color-verified)" }}>
            <Label>Your standing</Label>
            {!record || record.confirmed === 0 ? (
              <div className="grid gap-2 max-w-[36ch]">
                <div className="font-display font-[800] text-[20px] tracking-[-0.02em]">A record starts empty</div>
                <p className="text-[13px]">Every line on it is written by a counterparty who confirmed your work. You cannot write a word of it.</p>
              </div>
            ) : (
              <>
                <Dial value={record.score} max={100} size={148} hue="var(--color-verified-deep)" sub="out of 100" />
                {record.range && <p className="text-[12.5px] -mt-2">Between {record.range.lo} and {record.range.hi} over the last 90 days</p>}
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
            <H level={3} sub={`${plural(allJobs, "real job", "real jobs")}, by the state each is in now${demo.all > 0 ? `; ${plural(demo.all, "demonstration row", "demonstration rows")} not counted` : ""}.`}>Every job on Pantara</H>
            <StackBar parts={states} total={allJobs} />{/* every state named, with its count, even at nought: the legend says what a job can be */}
          </PRoom>
        </div>
      </div>

      {/* Every place, with what each one is for */}
      <section className="arrive grid gap-5" style={{ "--delay": "260ms" } as React.CSSProperties}>
        <H sub={`${placeCount} places, and what each one is for.`}>Every place in Pantara</H>{/* account doors (Settings, Help, Terms) live in the menu, not here */}
        <div className="grid gap-5">
          {places.map((g, gi) => g.items.length > 0 && (
            <div key={g.group} className="grid gap-2">
              <Label>{g.group}</Label>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-3">
                {g.items.map(({ path, g: guide }) => lockOf(locked, path) ? (
                  // not open yet: the place keeps its spot, dimmed, saying how it opens
                  <div key={path} className="grid gap-0.5 content-start pl-3 min-w-0 text-ink-3" style={{ boxShadow: "inset 3px 0 0 var(--color-line)" }}>
                    <b className="text-[13px] font-[650] flex items-center gap-1.5">{guide!.name}<Lock /><span className="sr-only">, not open yet</span></b>
                    <span className="text-[12.5px] leading-[1.35]">{lockOf(locked, path)}</span>
                  </div>
                ) : (
                  <Link key={path} href={path === "/record" ? recordHref : path} className="grid gap-0.5 content-start pl-3 min-w-0 hover:opacity-80" style={{ boxShadow: `inset 3px 0 0 ${PLACE_HUE[gi % PLACE_HUE.length]}` }}>
                    <b className="place-name text-[13px] font-[650]" style={{ "--place-deep": PLACE_INK[gi % PLACE_INK.length], "--place-solid": PLACE_HUE[gi % PLACE_HUE.length] } as React.CSSProperties}>{guide!.name}</b>{/* content-start: a row stretched to its tallest card no longer spread the title from its line (26 V-37) */}
                    <span className="text-[12.5px] text-ink-2 leading-[1.35]">{PLACE_LINE[path] ?? guide!.what}</span>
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
