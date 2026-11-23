import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { unreadCount } from "@/core/notify";
import { ButtonLink } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { Reveal } from "@/ui/motion";
import { PRoom, Label, H, Columns, Dial, Empty, Tile, FieldMark, Money } from "@/ui/proto";
import { workFigures, workList, openNow, viewerPlan, pulse } from "@/modules/jobs/queries";
import { marketCount, demoShown } from "@/modules/jobs/market-queries";
import { demoShownLine } from "@/core/settled";
import { recordSummary, firstSteps } from "@/modules/records/queries";
import { allFields } from "@/modules/companies/queries";
import { onboardedAt } from "@/modules/accounts/queries";
import { creditsLeft } from "@/modules/premium/queries";
import { ongoingProjects } from "@/modules/projects/queries";
import { unreadMessages } from "@/modules/messages/queries";
import { needsNow, projectsLive } from "@/modules/assistant/home";
import { overviewOf } from "@/modules/companies/overview";
import { Overview } from "@/modules/companies/ui/Overview";
import { AccountStrip } from "@/modules/assistant/ui/home/AccountStrip";
import { NeedsNow } from "@/modules/assistant/ui/home/NeedsNow";
import { ProjectsLive } from "@/modules/assistant/ui/home/ProjectsLive";
import { ChartView } from "@/modules/studio/ui/analytics/charts";
import { Shelf, ShelfArrows } from "@/ui/Shelf";
import { cookies } from "next/headers";
import { stepsOf } from "@/modules/search/nav-queries";
import { nextStep, NAV_COOKIE } from "@/modules/search/unlock";
import { GettingAround } from "@/modules/search/ui/GettingAround";
import { fmtDate } from "@/core/when";
import Link from "next/link";
import "./home-depth.css";

export const metadata = { title: "Home" };

const hueOf = (r: { hue_solid: string; hue_room: string; hue_deep: string }) => ({ solid: r.hue_solid, room: r.hue_room, deep: r.hue_deep });
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const LIVE = new Set(["open", "accepted", "delivered", "disputed"]);
const ROLE: Record<string, string> = { owner: "Owner", manager: "Manager", viewer: "Viewer" };

// Home, restructured after Kirill's review (2026-11-22: "Home should surface overdue items, account information, charts, diagrams,
// and live status animations; the home badge and irrelevant information should be removed"). The account first, then what needs the
// member now, their projects as live chains, their work and standing as charts, and the market's open work. The promise headline, the
// market-wide figures, the last settled jobs, how a job travels, every job on Pantara and the list of every place went (design/DEVIATIONS).
// Upstream's "Your Pantara" overview (client call 2026-11-07) sits after the projects, before the charts.
export default async function Home() {
  const actor = await viewer();
  if (!actor) redirect("/welcome");
  if (actor.operator && !actor.companyId) redirect("/ops"); // an operator without a company has nothing on the member home
  if (!actor.companyId && actor.verified && !(await onboardedAt(actor.personId))) redirect("/start"); // "who" not answered yet (Kirill 2026-10-21, stage 3)
  const co = actor.companyId;
  const [work, list, record, p, open, fields, listed, demo, plan, navSteps, jar, credits, projects, messages, notices, checks] = await Promise.all([
    co ? workFigures(co) : null, // the counts the head says (late, in hand, owed), demonstration rows not counted
    co ? workList(co, {}, { limit: 200 }) : null, // the rows "Needs you now" and the work chart are drawn from (the work list's own read)
    co ? recordSummary(co) : null,
    pulse(actor), openNow(actor, 6), allFields(),
    marketCount({}, actor), // what "See all" opens: the Market's own list, demonstration rows and all
    demoShown(actor),
    viewerPlan(co),
    co ? stepsOf(co) : null, // the places that open one after another, as the rail draws them (search/unlock)
    cookies(),
    co ? creditsLeft(co) : null,
    co ? ongoingProjects(co) : [],
    co ? unreadMessages(co, actor.personId) : 0, // this person's own read state (SPEC §Messages L339)
    unreadCount(actor.personId),
    co ? firstSteps(actor.personId, co) : null,
  ]);
  const showAll = jar.get(NAV_COOKIE)?.value === "all";
  const gettingAround = !!navSteps && !actor.operator && !showAll; // the card shows its steps (search/ui/GettingAround)
  // a company with no jobs and no confirmed work yet gets its first four steps at the top, each ticked from its own row
  const fresh = !!work && work.total === 0 && (!record || record.confirmed === 0);
  const steps = fresh ? checks : null;
  // once a company has started, Home carries an oversight of its own Pantara (client call 2026-11-07: "The home should be an oversight of your Pantara")
  const overview = !fresh && co ? await overviewOf(co, actor.personId) : null;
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

  const owed = Object.entries(work?.owed ?? {}).map(([currency, minor]) => ({ currency, minor }));
  const needs = list ? needsNow(list, { messages, notices, owed }) : { rows: [], more: 0 };
  // the work chart counts real rows only; demonstration rows still show in the list above, tagged
  const real = list ? list.rows.filter((r) => !r.demo) : [];
  const demoRows = list ? list.rows.length - real.length : 0;
  const segs = [
    { label: "Late", value: real.filter((r) => r.overdue).length, color: "var(--color-disputed)" },
    { label: "Your move", value: real.filter((r) => r.move && !r.overdue).length, color: "var(--color-brand)" },
    { label: "Waiting", value: real.filter((r) => !r.move && !r.overdue && LIVE.has(r.state)).length, color: "var(--color-gold)" },
    { label: "Done", value: real.filter((r) => r.state === "confirmed" || r.state === "paid").length, color: "var(--color-verified)" },
  ].map((s) => ({ ...s, note: String(s.value) })); // the legend says each count beside its name
  const workTotal = segs.reduce((t, s) => t + s.value, 0);
  const live = projectsLive(projects, (d) => fmtDate(d, actor.settings));
  const byField = fields.filter((f) => f.open || (p.byField[f.id] ?? 0) > 0).map((f) => ({ label: f.id, value: p.byField[f.id] ?? 0, hue: f.hue_solid, href: `/market?field=${f.id}` })).sort((a, z) => z.value - a.value);
  const openDemo = open.filter((j) => j.demo).length;
  const recordHref = actor.companyHandle ? `/record/${actor.companyHandle}` : "/record";

  return (
    <div className="grid gap-10 md:gap-14 pt-2 min-w-0">
      {/* the account: who you act as, your plan and identity, and five figures that are doors */}
      <PRoom tone="dark" flush className="px-6 py-7 md:px-10 md:py-8">
        <AccountStrip a={{
          first: actor.personName?.trim().split(/\s+/)[0] ?? null, company: actor.companyName ?? "Your company", role: actor.role ? ROLE[actor.role] ?? null : null,
          plan: credits?.plan ?? null, identity: checks ? checks.identity : undefined,
          overdue: work?.overdue ?? 0, held: work?.held ?? 0, owed, score: record && record.confirmed > 0 ? record.score : null,
          credits: credits ? { left: Number(credits.left), monthly: Number(credits.monthly ?? 0) } : null,
          canPost: canPost.ok, why: actor.companyId && actor.companyState !== "restricted" && !canPost.ok ? canPost.why : null,
        }}>
          {todo && (
            <section className="grid gap-3 border-t border-oline pt-5" aria-labelledby="first-h">
              <Label><span id="first-h">Do these first · {todo.filter((t) => t.done).length} of {todo.length} done</span></Label>
              <ol className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {todo.map((t, i) => (
                  <li key={t.what} className="rounded-[20px] border border-oline p-4 grid gap-2 content-start min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span aria-hidden className={`w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold shrink-0 ${t.done ? "bg-brand text-[#1b1420]" : "border border-oline text-oink"}`}>{t.done ? "✓" : i + 1}</span>
                      <span className={`font-display font-[800] text-[16px] tracking-[-0.02em] leading-[1.15] ${t.done ? "text-oink-2 line-through" : "text-oink"}`}><span className="sr-only">{t.done ? "Done: " : "To do: "}</span>{t.what}</span>
                    </div>
                    {!t.done && <p className="text-[12.5px] text-oink-2 leading-[1.4]">{t.why}</p>}
                    {!t.done && <div className="flex gap-3 flex-wrap text-[13px] font-semibold" role="group" aria-label={t.what}><Link href={t.href} className="text-brand underline">{t.act}</Link>{t.alt && <Link href={t.alt.href} className="text-brand underline">{t.alt.act}</Link>}</div>}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </AccountStrip>
      </PRoom>

      {/* a new company: the three steps that open the rest of Pantara, the next one with its doors (search/unlock) */}
      {navSteps && !actor.operator && nextStep(navSteps) && <div className="arrive" style={{ "--delay": "40ms" } as React.CSSProperties}><GettingAround steps={navSteps} showAll={showAll} canPost={canPost.ok} /></div>}

      {/* what needs the member now: late first, then their moves, then what falls due this week, messages, notices and money */}
      <section className="arrive grid gap-4" style={{ "--delay": "80ms" } as React.CSSProperties} aria-labelledby="needs-h">
        <H sub={needs.rows.length ? "Late first, then your moves, then what falls due this week." : undefined} right={<ButtonLink href="/work" tone="quiet" size="sm">Open My Work</ButtonLink>}><span id="needs-h">Needs you now</span></H>
        {needs.rows.length === 0
          ? <EmptyState title="Nothing needs you" what="Nothing is late and no move is yours. What is in play waits on the other side." next={{ label: "Open the market", href: "/market" }} />
          : <NeedsNow rows={needs.rows} more={needs.more} />}
        {needs.rows.some((r) => r.demo) && work && work.uncounted > 0 && <p className="text-[12.5px] text-ink-3">{demoShownLine(work.uncounted)}</p>}
      </section>

      {/* the member's projects as live chains: done ticked, the step in hand ringing out, a late one in red */}
      {live.length > 0 && (
        <section className="arrive grid gap-4" style={{ "--delay": "120ms" } as React.CSSProperties} aria-labelledby="live-h">
          <H sub="Each project as its line of steps, as it stands right now." right={<ButtonLink href="/projects" tone="quiet" size="sm">All projects</ButtonLink>}><span id="live-h">Your projects, live</span></H>
          <ProjectsLive projects={live} />
        </section>
      )}

      {/* Your Pantara: one tile per place, each with its figure and a door; earned, owed to Pantara, open, views and the rest (what is in
          your hands and the credits left are the account strip's, above) */}
      {overview && <div className="arrive grid min-w-0" style={{ "--delay": "140ms" } as React.CSSProperties}><Overview o={overview} company={actor.companyName ?? "Your company"} /></div>}

      {/* the charts: the member's work by where it stands, their standing, and the market's open work by field */}
      <div className="arrive grid gap-4 md:grid-cols-2 xl:grid-cols-[1.1fr_0.9fr_1.2fr] items-stretch" style={{ "--delay": "160ms" } as React.CSSProperties}>
        <PRoom className="grid gap-4 content-start min-w-0">
          <H level={3} sub={workTotal ? `${plural(workTotal, "job", "jobs")} of yours${demoRows ? `; ${plural(demoRows, "demonstration row", "demonstration rows")} not counted` : ""}.` : undefined}>Your work</H>
          {workTotal === 0 ? <Empty title="No work yet">Jobs you post or take show here by where they stand.</Empty>
            : <Reveal><ChartView chart={{ kind: "donut", segs, label: `Your work: ${segs.map((s) => `${s.value} ${s.label.toLowerCase()}`).join(", ")}` }} /></Reveal>}
        </PRoom>
        <PRoom className="grid gap-3 justify-items-center content-start text-center min-w-0" style={{ boxShadow: "inset 0 3px 0 var(--color-verified)" }}>
          <Label>Your standing</Label>
          {!record || record.confirmed === 0 ? (
            <div className="grid gap-2 max-w-[32ch]">
              <div className="font-display font-[800] text-[20px] tracking-[-0.02em]">A record starts empty</div>
              <p className="text-[13px]">Every line on it is written by a company that confirmed your work.</p>
            </div>
          ) : (
            <>
              <Dial value={record.score} max={100} size={128} hue="var(--color-verified-deep)" sub="out of 100" />
              <p className="text-[12.5px] -mt-1">{plural(record.confirmed, "job", "jobs")} delivered for {plural(record.counterparties, "company", "companies")}{record.failed > 0 ? `, ${record.failed} failed` : ""}</p>
            </>
          )}
          <ButtonLink href={recordHref} tone="line" size="sm">Open your record</ButtonLink>
        </PRoom>
        <PRoom className="grid gap-3 content-start min-w-0 md:col-span-2 xl:col-span-1">
          <H level={3} sub={demo.open > 0 ? `Real jobs only; ${plural(demo.open, "demonstration row", "demonstration rows")} not counted.` : "Real jobs only."}>Open work by field</H>
          {byField.every((f) => f.value === 0) ? <p className="text-[13px] text-ink-2">Nothing real is open in any field right now.</p> : <div className="overflow-hidden"><Columns items={byField.filter((f) => f.value > 0)} height={92} /></div>}
        </PRoom>
      </div>

      {/* Open right now: open jobs, the most looked at this week first */}
      <section className="arrive grid gap-5" style={{ "--delay": "200ms" } as React.CSSProperties}>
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
    </div>
  );
}
