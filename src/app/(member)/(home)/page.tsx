import { redirect } from "next/navigation";
import { viewer, suspendedHere } from "@/core/session";
import { allowed } from "@/core/authz";
import { unreadCount } from "@/core/notify";
import { ButtonLink } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { Reveal } from "@/ui/motion";
import { PRoom, Label, H, ValueBars, Empty } from "@/ui/proto";
import { ScoreCard } from "@/ui/ScoreCard";
import { workFigures, workList, pulse } from "@/modules/jobs/queries";
import { marketFieldCounts } from "@/modules/jobs/market-queries";
import { recordSummary, firstSteps as checksOf } from "@/modules/records/queries";
import { allFields, fieldsOf } from "@/modules/companies/queries";
import { onboardedAt, preferencesOf } from "@/modules/accounts/queries";
import { creditsLeft } from "@/modules/premium/queries";
import { ownerToDos } from "@/modules/studio/queries";
import { ruleToDos, seesRuleWork } from "@/modules/projects/rule-queries";
import { topUpToDo } from "@/modules/projects/switches";
import { ongoingProjects } from "@/modules/projects/queries";
import { unreadMessages } from "@/modules/messages/queries";
import { needsNow, projectsLive } from "@/modules/assistant/home";
import { overviewOf } from "@/modules/companies/overview";
import { Overview } from "@/modules/companies/ui/Overview";
import { AccountStrip } from "@/modules/assistant/ui/home/AccountStrip";
import { NeedsNow } from "@/modules/assistant/ui/home/NeedsNow";
import { ProjectsLive } from "@/modules/assistant/ui/home/ProjectsLive";
import { ChartView } from "@/modules/studio/ui/analytics/charts";
import { cookies } from "next/headers";
import { stepsOf } from "@/modules/search/nav-queries";
import { nextStep, NAV_COOKIE } from "@/modules/search/unlock";
import { GettingAround } from "@/modules/search/ui/GettingAround";
import { fmtDate } from "@/core/when";
import Link from "next/link";
import { firstSteps, inFieldsOf } from "./start";
import "./home-depth.css";

export const metadata = { title: "Home" };

const LIVE = new Set(["open", "accepted", "delivered", "disputed"]);
const ROLE: Record<string, string> = { owner: "Owner", manager: "Manager", viewer: "Viewer" };

// Home (Kirill's review 2026-11-22, the call of 2026-11-07, and his word of 2026-11-27: "think about useful info ... what would be useful for a
// new user to see"). The account and the steps still to do first; then a fresh company sees what it can do now (the work in its fields,
// posting, the Studio, its credits) and the market's open work by field, and nothing that only says "nothing yet". Once it has started:
// Your Pantara, its work, standing and the open work by field, its projects as live chains and what needs the member now.
export default async function Home() {
  const actor = await viewer();
  if (!actor) redirect((await suspendedHere()) ? "/enter" : "/welcome"); // a session ended by a suspension is told why at sign-in (QA 2026-12-12 #43)
  if (actor.operator && !actor.companyId) redirect("/ops"); // an operator without a company has nothing on the member home
  if (!actor.companyId && actor.verified && !(await onboardedAt(actor.personId))) redirect("/start"); // "who" not answered yet (Kirill 2026-10-21, stage 3)
  const co = actor.companyId;
  const [work, list, record, p, fields, navSteps, jar, credits, projects, messages, notices, checks, mine, prefs, counts, yours, ruleWork, topUp] = await Promise.all([
    co ? workFigures(co) : null, // the counts the head says (late, in hand, owed), demonstration rows not counted
    co ? workList(co, {}, { limit: 200 }) : null, // the rows "Needs you now" and the work chart are drawn from (the work list's own read)
    co ? recordSummary(co) : null,
    pulse(actor), allFields(),
    co ? stepsOf(co) : null, // the places that open one after another, as the rail draws them (search/unlock)
    cookies(),
    co ? creditsLeft(co) : null,
    co ? ongoingProjects(co) : [],
    co ? unreadMessages(co, actor.personId) : 0, // this person's own read state (SPEC §Messages L339)
    unreadCount(actor.personId),
    co ? checksOf(actor.personId, co) : null,
    co ? fieldsOf(co) : null, preferencesOf(actor.personId), // the company's fields and the sectors picked when joining
    co ? marketFieldCounts({}, actor) : null, // the Market's open jobs per field, as its Field menu counts them
    co ? ownerToDos(co) : [], // the owner's own jobs in their projects, as each project's "Waiting on you" counts them (Checklist 46)
    co && seesRuleWork(actor) ? ruleToDos(co) : [], // work a Rule put on the to-do list (Checklist 7, 43)
    co && actor.role === "owner" ? topUpToDo(co) : null, // a top-up asked for at 80% of the month's credits (Checklist 43.3)
  ]);
  const showAll = jar.get(NAV_COOKIE)?.value === "all";
  const gettingAround = !!navSteps && !actor.operator && !showAll; // the card shows its steps (search/ui/GettingAround)
  // a company with no jobs and no confirmed work yet: its first steps at the top, each ticked from its own row, and what it can do now
  const fresh = !!work && work.total === 0 && (!record || record.confirmed === 0);
  // once a company has started, Home carries an oversight of its own Pantara (client call 2026-11-07: "The home should be an oversight of your Pantara")
  const overview = !fresh && co ? await overviewOf(co, actor.personId) : null;
  const onboarded = fresh && checks ? !!(await onboardedAt(actor.personId)) : true;
  // a viewer or a restricted company is not offered doors that refuse on the far side; the banner above every page says why (G.md D4, D11)
  const canPost = allowed(actor, "job.post", null);
  const todo = fresh && checks ? firstSteps(checks, { onboarded, verified: actor.verified, solo: actor.companyKind === "individual", canPost: canPost.ok, gettingAround }) : null;
  const inFields = counts ? inFieldsOf(fields, [...(mine?.worked ?? []), ...(mine?.wanted ?? []), ...(prefs?.sectors ?? [])], counts) : null;
  const creditsNow = credits ? { left: Number(credits.left), monthly: Number(credits.monthly ?? 0) } : null;

  const owed = Object.entries(work?.owed ?? {}).map(([currency, minor]) => ({ currency, minor }));
  const needs = list ? needsNow(list, { messages, notices, owed, yours, rules: ruleWork, topUp }, new Date(), 6) : { rows: [], more: 0 }; // six, two to a row (user 2026-11-24: it took too much space)
  // the work chart counts real rows only; demonstration rows still show in the list above, tagged
  const real = list ? list.rows.filter((r) => !r.demo) : [];
  const segs = [
    { label: "Late", value: real.filter((r) => r.overdue).length, color: "var(--color-disputed)" },
    { label: "Your move", value: real.filter((r) => r.move && !r.overdue).length, color: "var(--color-brand)" },
    { label: "Waiting", value: real.filter((r) => !r.move && !r.overdue && LIVE.has(r.state)).length, color: "var(--color-gold)" },
    { label: "Done", value: real.filter((r) => r.state === "confirmed" || r.state === "paid").length, color: "var(--color-verified)" },
  ].map((s) => ({ ...s, note: String(s.value) })); // the legend says each count beside its name
  const workTotal = segs.reduce((t, s) => t + s.value, 0);
  const live = projectsLive(projects, (d) => fmtDate(d, actor.settings));
  const byField = fields.filter((f) => f.open || (p.byField[f.id] ?? 0) > 0).map((f) => ({ label: f.id, name: f.name, value: p.byField[f.id] ?? 0, hue: f.hue_solid, href: `/market?field=${f.id}` })).sort((a, z) => z.value - a.value);
  const recordHref = actor.companyHandle ? `/record/${actor.companyHandle}` : "/record";
  const openByField = (
    <PRoom className="grid gap-3 content-start min-w-0 md:col-span-2 xl:col-span-1">
      <H level={3} right={fresh ? <ButtonLink href="/market" tone="quiet" size="sm">Open the Market</ButtonLink> : undefined}>Open work by field</H>
      {byField.every((f) => f.value === 0) ? <Empty title="Nothing open" /> : <Reveal className="overflow-hidden p-1 -m-1"><ValueBars items={byField.filter((f) => f.value > 0)} height={120} /></Reveal>}
    </PRoom>
  );

  return (
    <div className="grid gap-10 md:gap-14 pt-2 min-w-0">
      {/* the account: who you act as, your plan and identity; a fresh company's first steps under it */}
      <PRoom tone="dark" flush className="px-6 py-7 md:px-10 md:py-8">
        <AccountStrip a={{
          first: actor.personName?.trim().split(/\s+/)[0] ?? null, company: actor.companyName ?? "Your company", role: actor.role ? ROLE[actor.role] ?? null : null,
          plan: credits?.plan ?? null, planCode: credits?.code ?? null, handle: actor.companyHandle, identity: checks ? checks.identity : undefined,
          overdue: work?.overdue ?? 0, held: work?.held ?? 0, owed, score: record && record.confirmed > 0 ? record.score : null,
          credits: creditsNow, canPost: canPost.ok, why: actor.companyId && actor.companyState !== "restricted" && !canPost.ok ? canPost.why : null, doors: !(fresh && co),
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

      {/* Your Pantara once started (earned, the money coming, the work in hand, open, projects, the work in its fields, credits); a fresh
          company's "Start here" with what it can do now. A tile that would only say nothing yet waits until there is data */}
      {co && <div className="arrive grid min-w-0" style={{ "--delay": "80ms" } as React.CSSProperties}><Overview o={overview} active={projects.length} credits={creditsNow} coming={owed} inFields={inFields} start={{ canPost: canPost.ok, companies: p.withRecord }} /></div>}

      {/* the charts: the member's work by where it stands, their standing, and the market's open work by field; a fresh company has no work
          or standing to draw yet, so it sees the open work alone */}
      {fresh ? <div className="arrive grid min-w-0" style={{ "--delay": "110ms" } as React.CSSProperties}>{openByField}</div> : (
        <div className="arrive grid gap-4 md:grid-cols-2 xl:grid-cols-[1.1fr_0.9fr_1.2fr] items-stretch" style={{ "--delay": "110ms" } as React.CSSProperties}>
          <PRoom className="grid gap-4 content-start min-w-0">
            <H level={3}>Your work</H>
            {/* the ring fills the card, its total in the middle (user 2026-11-24: "big enough to fill the card") */}
            {workTotal === 0 ? <Empty title="No work yet" />
              : <Reveal className="self-center"><ChartView big chart={{ kind: "donut", segs, label: `Your work: ${segs.map((s) => `${s.value} ${s.label.toLowerCase()}`).join(", ")}` }} /></Reveal>}
          </PRoom>
          {/* the score as the one Trust Score card the platform wears everywhere (client 2026-12-03: "keep this design everywhere") */}
          <PRoom className="grid gap-3 justify-items-center content-center text-center min-w-0 overflow-hidden" style={{ boxShadow: "inset 0 3px 0 var(--color-verified)" }}>
            <Label>Your standing</Label>
            {/* one score everywhere (client checklist 2026-12-14: "today Home shows 0 and the project shows 76"): the same stored score the
                record and the project head show, before the first confirmed job too, saying so */}
            {record ? <ScoreCard value={record.score} max={100} sub={record.confirmed === 0 ? "out of 100 · no confirmed work yet" : "out of 100"} />
              : <div className="font-display font-[800] text-[20px] tracking-[-0.02em]">No company yet</div>}
            <ButtonLink href={recordHref} tone="line" size="sm">Open your record</ButtonLink>
          </PRoom>
          {openByField}
        </div>
      )}

      {/* the member's projects as live chains: done ticked, the step in hand filled, a late one in red */}
      {live.length > 0 && (
        <section className="arrive grid gap-4" style={{ "--delay": "120ms" } as React.CSSProperties} aria-labelledby="live-h">
          {/* six at most here, the rest one press away (user 2026-11-27: "max 6 projects and 6 needs you now") */}
          <H right={<ButtonLink href="/projects" tone="quiet" size="sm">All projects{projects.length > live.length ? ` · ${projects.length - live.length} more` : ""}</ButtonLink>}><span id="live-h">Your projects, live</span></H>
          <ProjectsLive projects={live} />
        </section>
      )}

      {/* what needs the member now: late first, then their moves, then what falls due this week, messages, notices and money; a fresh company
          has its steps above instead of a panel that says nothing needs it */}
      {(!fresh || needs.rows.length > 0) && (
        <section className="arrive grid gap-4" style={{ "--delay": "140ms" } as React.CSSProperties} aria-labelledby="needs-h">
          <H right={<ButtonLink href="/work" tone="quiet" size="sm">Open My Work{needs.more > 0 ? ` · ${needs.more} more` : ""}</ButtonLink>}><span id="needs-h">Needs you now</span></H>
          {needs.rows.length === 0
            ? <EmptyState title="Nothing needs you" what="Nothing is late and no move is yours. What is in play waits on the other side." next={{ label: "Open the market", href: "/market" }} />
            : <NeedsNow rows={needs.rows} />}
        </section>
      )}
    </div>
  );
}
