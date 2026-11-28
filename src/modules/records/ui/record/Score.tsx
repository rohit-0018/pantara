// The score, explained where it is shown (design/04 §The score; design/21): four parts, each its points out of its ceiling, what
// earns it in plain words and the one thing that would raise it; for the record's own company a short list of what to do next,
// ranked by points; and what moved it. Every figure comes from score_components as score.ts wrote them. The only arithmetic here
// is "what the next step would add", which reruns score.ts's own formula one step ahead and never feeds the score itself. It plays once
// as it comes into view (2026-11-28: "do animations on how it works"): the total counts up, the bar sweeps in, the line at 50 rises, the
// four figures count, each part's bar fills in turn and the next points pop; a part opened slides its facts in. The server and a reader
// with reduced motion get the finished figures (ui/motion: nothing waits before the browser has it).
import Link from "next/link";
import type { ReactNode } from "react";
import { fmtDate, fmtMonth, type Fmt } from "@/core/when";
import { betaQuantile } from "@/core/stats";
import { H } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import { scoreSplit, CONDUCT, type Components } from "../../score";
import type { RecordView, ScoreTrace, TraceJob } from "../../queries";
import { Faced } from "@/ui/FaceName";
import { Reveal as Play, CountFigure } from "@/ui/motion";
import "./depth.css";

const SELF_CAP = 50;
const Q05_PRIOR = betaQuantile(0.05, 2, 2);
/** score.ts's delivery points for a given α and β; used only to say what one more confirmed job would add. */
const deliveryFor = (alpha: number, beta: number) => Math.round(50 * Math.max(0, (betaQuantile(0.05, alpha, beta) - Q05_PRIOR) / (1 - Q05_PRIOR)));

/** What the cause event of a score change was, in a member's words. */
export const CAUSE: Record<string, string> = {
  "job.confirmed": "a job both sides confirmed", "job.paid": "a job settled", "identity.passed": "an identity check passed", "licence.confirmed": "a licence confirmed",
  "record.changed": "the record changed", "profile.changed": "the profile changed", "job.handed_back": "a job handed back", "dispute.decided": "a dispute decided",
  "hold.released": "money released", "vouch.confirmed": "a vouch (no points)", "document.uploaded": "a document attached", "document.removed": "a document removed",
  "company.changed": "the company details changed", "company.fields_changed": "the fields changed", "person.profile_changed": "a personal profile changed",
  "person.verified": "the email was confirmed", "password.reset": "the email was confirmed by a password reset", "identity.failed": "an identity check did not pass",
  "report.decided": "a report about a message it sent was upheld", "appeal.decided": "an appeal upheld: a report about its messages no longer counts", "report.aged_out": "an upheld report about a message turned a year old",
};
/** A cause with no entry above still reads as words: "company.fields_changed" → "company fields changed", never the raw code. */
export const causeWords = (name: string) => CAUSE[name] ?? name.replace(/[._]/g, " ");
/** The cause as this record saw it: a confirmed job this company posted moves paying, not delivery, so it is never told as work
 *  confirmed for them beside "0 confirmed jobs" (26 V-14). */
export function causeFor(name: string, data: unknown, companyId: string, own: boolean | null = true): string {
  const d = (data ?? {}) as { posterCompanyId?: string; holderCompanyId?: string };
  // a client's check or people moved this company's delivery (rules 3): theirs, not this company's
  if (own === false && name === "identity.passed") return "an identity check passed at a company they did work for";
  if (own === false && name.startsWith("member.")) return "a change of people at a company they did work for";
  if ((name === "job.confirmed" || name === "job.paid") && d.posterCompanyId === companyId) return name === "job.paid" ? "a job they posted, settled" : "a job they posted, confirmed by both sides";
  if (name === "job.confirmed" && d.holderCompanyId === companyId) return "a job they did, confirmed by both sides";
  return causeWords(name);
}

type Step = { what: string; gain: number; href: string; act: string; effort?: number };
export type Part = { key: "identity" | "profile" | "delivery" | "paying" | "conduct"; name: string; pts: number; of: number; hue: string; earns: string; facts: { label: string; ok: boolean }[]; next: Step | null; nextNote?: string };

const GROUNDS: { key: keyof Components["profile"]["grounds"]; label: string; act: string; href: string }[] = [
  { key: "description", label: "A description of 40 characters or more", act: "Write a description", href: "/settings#company" },
  { key: "location", label: "A location", act: "Add a location", href: "/settings#company" },
  { key: "fields", label: "Fields of work", act: "Pick your fields", href: "/settings#company" },
  { key: "licence", label: "A licence confirmed by somebody outside the company", act: "Declare a licence", href: "/settings#record" },
  { key: "document", label: "A document attached", act: "Attach a document", href: "/settings#record" },
  { key: "personal_profile", label: "A personal profile shown with the record", act: "Write and attach your profile", href: "/settings#account" },
];

/** The four parts, each with its facts and every step that would raise it, ranked; `next` is the best of them. */
export function scoreParts(c: Components, kind: string): { parts: Part[]; steps: (Step & { part: string })[]; selfSupplied: number; counted: boolean; r3: boolean; verified: boolean } {
  const counted = !!c.identity; // a company nothing has moved yet has no components stored; its facts are not known here
  const id = c.identity ?? { points: 0, emailProven: false, identityPassed: false, entityPassed: false };
  const pr = c.profile ?? { points: 0, grounds: {} as Components["profile"]["grounds"] };
  const de = c.delivery ?? { points: 0, alpha: 2, beta: 2, q05: 0, confirmed: 0, failures: 0, counterparties: 0 };
  const pa = c.paying ?? { points: 0, onTime: 0, posted: 0 };
  const co = c.conduct;
  const selfSupplied = id.points + pr.points;
  const individual = kind === "individual";
  // rules 3: once verified, checks and facts count 50 whatever they add up to (Milestones p1 §5 "starting at 50 after verification")
  const r3 = (c.rules ?? 1) >= 3, verified = !!id.verified;
  const base = verified ? SELF_CAP : Math.min(SELF_CAP, selfSupplied);
  const capped = (g: number, verifies = false) => (verified || (r3 && verifies) ? SELF_CAP : Math.min(SELF_CAP, selfSupplied + g)) - base; // self-supplied points stop counting at 50

  const idSteps: Step[] = [
    !id.emailProven && { what: "Confirm the email address", gain: capped(8), href: "/verify", act: "Confirm the email" },
    !id.identityPassed && { what: individual ? "Pass the identity check" : "Pass a person identity check", gain: capped(individual ? 12 : 6, individual || id.entityPassed), href: "/settings#verification", act: "Start the check" },
    !individual && !id.entityPassed && { what: "Pass the company check", gain: capped(6, id.identityPassed), href: "/settings#verification", act: "Start the check" },
  ].filter((s): s is Step => !!s);
  const prSteps: Step[] = verified ? [] : GROUNDS.filter((g) => !pr.grounds?.[g.key]).map((g) => ({ what: g.label, gain: capped(5), href: g.href, act: g.act }));

  // delivery: one more job confirmed by a company not yet worked with adds 1 to α; say how many such jobs the next point takes
  let more = 1; while (more < 25 && deliveryFor(de.alpha + more, de.beta) <= de.points) more++;
  const deGain = deliveryFor(de.alpha + more, de.beta) - de.points;
  const by = r3 ? "a verified company" : "a company";
  const deStep: Step | null = de.points >= 50 ? null : { what: more === 1 ? `One more job confirmed by ${by} you have not worked with` : `${more} more jobs confirmed, each by ${by} you have not worked with`, gain: deGain, href: "/market", act: "Find work", effort: more };

  // paying: on-time releases over confirmed jobs posted, from the third
  let paStep: Step | null = null;
  if (pa.posted < 3) { const need = 3 - pa.posted; paStep = { what: `${need} more of your posted jobs confirmed, and paid within 3 days of confirming`, gain: Math.round(25 * (pa.onTime + need) / 3), href: "/jobs/new", act: "Post a job", effort: need }; }
  else if (pa.onTime < pa.posted) paStep = { what: "Pay the next confirmed job within 3 days", gain: Math.round(25 * (pa.onTime + 1) / (pa.posted + 1)) - pa.points, href: "/work?side=issued", act: "See what you owe" };

  const parts: Part[] = [
    { key: "identity", name: "Who they are", pts: id.points, of: 20, hue: "var(--color-d-in)", earns: (individual ? "8 for a confirmed email, 12 for a passed identity check." : "8 for a confirmed email, 6 for a person check, 6 for a company check.") + (r3 ? ` Once ${individual ? "the identity check passes" : "both checks pass"}, checks and facts count 50 together.` : ""),
      facts: [{ label: "Email confirmed", ok: id.emailProven }, { label: individual ? "Identity checked" : "A person checked", ok: id.identityPassed }, ...(individual ? [] : [{ label: "Company checked", ok: id.entityPassed }]),
        ...(r3 ? [{ label: verified ? "Verified, so it starts at 50" : "Starts at 50 once verified", ok: verified }] : [])], next: idSteps[0] ?? null },
    { key: "profile", name: "What the record says", pts: pr.points, of: 30, hue: "var(--color-d-in)", earns: r3 ? "5 for each of six facts on the record, until it is verified." : "5 for each of six facts on the record.",
      facts: GROUNDS.map((g) => ({ label: g.label, ok: !!pr.grounds?.[g.key] })), next: prSteps[0] ?? null, nextNote: verified ? "Verified: checks and facts already count 50, so another fact adds no points." : undefined },
    { key: "delivery", name: "Work others confirmed", pts: de.points, of: 50, hue: "var(--color-verified-deep)", earns: `Jobs the paying company ticked as done${r3 ? ", when that company is verified" : ""}. It reads the cautious end, so many clients count more than many jobs for one.`,
      facts: [{ label: `${de.confirmed} confirmed ${de.confirmed === 1 ? "job" : "jobs"}, for ${de.counterparties} ${de.counterparties === 1 ? "company" : "companies"}`, ok: de.confirmed > 0 },
        ...(de.unverified ? [{ label: `${de.unverified} more for companies not verified, not counted`, ok: false }] : []), { label: de.failures ? `${de.failures} handed back or lost a dispute, each counted in full against` : "None handed back or lost", ok: de.failures === 0 }], next: deStep,
      nextNote: "A repeat client's 2nd job counts half, the 3rd a third." },
    { key: "paying", name: "Paying on time", pts: pa.points, of: 25, hue: "var(--color-gold)", earns: "Share of confirmed jobs they posted whose money was released within 3 days. Counts from the third.",
      // under three it scores nothing, and says so beside the count, so "0 points" never reads against "2 of 2 paid on time" (26 V-14)
      facts: [{ label: pa.posted ? `${pa.onTime} of ${pa.posted} posted ${pa.posted === 1 ? "job" : "jobs"} paid on time${pa.posted < 3 ? `; it scores from the third (${3 - pa.posted} to go)` : ""}` : "No posted job confirmed yet", ok: pa.posted >= 3 && pa.onTime === pa.posted }], next: paStep },
    // rules 4: taken off, never earned, so it has no step to raise it (Capital Tab p4)
    ...(co ? [{ key: "conduct" as const, name: "Reports about its messages", pts: co.points, of: CONDUCT.most, hue: "var(--color-disputed-deep)", earns: `${CONDUCT.each} off for each report about a message it sent that a person on Pantara upheld, at most ${CONDUCT.most}, for a year. A report nobody upheld takes nothing.`,
      facts: [{ label: co.upheld ? `${co.upheld} upheld ${co.upheld === 1 ? "report" : "reports"} about messages in the last year` : "No upheld report about its messages", ok: co.upheld === 0 }], next: null, nextNote: co.upheld ? "Each stops counting a year after it was upheld, or when an appeal against it is upheld." : "Nothing taken off." }] : []),
  ];
  const steps = [...idSteps.map((s) => ({ ...s, part: "Who they are" })), ...prSteps.map((s) => ({ ...s, part: "What the record says" })), ...(deStep ? [{ ...deStep, part: "Work others confirmed" }] : []), ...(paStep ? [{ ...paStep, part: "Paying on time" }] : [])]
    .filter((s) => s.gain > 0).sort((a, z) => z.gain / (z.effort ?? 1) - a.gain / (a.effort ?? 1)); // points per job it takes first
  if (!counted) return { parts: parts.map((p) => ({ ...p, facts: [], next: null, nextNote: undefined })), steps: [], selfSupplied, counted, r3, verified };
  return { parts, steps, selfSupplied, counted, r3, verified };
}

const RAISE_SHOWN = 4;
const plus = (n: number) => (n > 0 ? `+${n}` : String(n));

/** One bar of 100 (user 2026-11-28: "how it's made, please fix it"): the total first, then the bar split into checks others made, what
 *  they said about themselves (the two counted to 50, the line), work others confirmed and paying, and under it each of the four as its
 *  figure and its name, so the sum reads at a glance. The split is scoreSplit(), the one the credential prints (26 C-8). */
function Sum({ parts, score, selfSupplied, r3, verified, individual }: { parts: Part[]; score: number; selfSupplied: number; r3: boolean; verified: boolean; individual: boolean }) {
  const pts = (k: string) => parts.find((p) => p.key === k)!.pts;
  const { checked, said, delivery, paying } = scoreSplit({ identity: { points: pts("identity"), verified } as Components["identity"], profile: { points: pts("profile") } as Components["profile"], delivery: { points: pts("delivery") } as Components["delivery"], paying: { points: pts("paying") } as Components["paying"] });
  const off = -(parts.find((p) => p.key === "conduct")?.pts ?? 0), earned = checked + said + delivery + paying;
  const segs = [{ n: checked, label: "checked by others (email, identity)", bg: "var(--color-d-in-deep)", fg: "var(--color-d-in-deep)" }, { n: said, label: "said about themselves", bg: "var(--color-d-in)", fg: "var(--color-d-in-deep)" }, { n: delivery, label: "work others confirmed", bg: "var(--color-verified-deep)", fg: "var(--color-verified-deep)" }, { n: paying, label: "paying on time", bg: "var(--color-gold)", fg: "var(--color-gold-deep)" }];
  return (
    <div className="grid gap-4">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <p className="flex items-baseline gap-1.5"><b className="font-display font-[800] text-[44px] leading-none tracking-[-0.04em] tabular-nums"><CountFigure text={String(score)} ms={1100} /></b><span className="text-[15px] font-semibold text-ink-2">of 100</span></p>
        <p className="text-[12.5px] text-ink-2 pb-1">The line marks 50</p>
      </div>
      <div className="relative h-3.5 rounded-full bg-sunk overflow-hidden flex" role="img" aria-label={`${checked} checked by others, ${said} said about themselves, ${delivery} work others confirmed, ${paying} paying on time${off ? `, ${off} taken off for upheld reports about messages` : ""}: ${score} of 100`}>
        <span aria-hidden className="grow-x absolute inset-0 flex" style={{ "--i": 0, animationDuration: "1100ms" } as React.CSSProperties}>{segs.map((s) => s.n > 0 && <span key={s.label} style={{ width: `${s.n}%`, background: s.bg }} className="h-full border-r-2 border-surface last:border-r-0" />)}</span>
        {off > 0 && <span aria-hidden className="absolute top-0 bottom-0" style={{ left: `${Math.max(0, Math.min(100, earned) - off)}%`, width: `${Math.min(off, Math.min(100, earned))}%`, background: "repeating-linear-gradient(135deg, var(--color-disputed-deep) 0 3px, var(--color-surface) 3px 6px)" }} />}
        <span aria-hidden className="sc-line absolute top-0 bottom-0 left-1/2 w-[2px] bg-ink" />
      </div>
      <ul className={`grid grid-cols-2 ${off > 0 ? "md:grid-cols-5" : "md:grid-cols-4"} gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]`}>
        {segs.map((s, i) => (
          <li key={s.label} className="sc-cell bg-surface px-3.5 py-3 grid gap-1 content-start min-w-0" style={{ "--i": i } as React.CSSProperties}>
            <b className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums" style={{ color: s.n ? s.fg : undefined }}><CountFigure text={String(s.n)} ms={900} /></b>
            <span className="flex items-start gap-1.5 text-[12.5px] leading-[1.35] text-ink-2"><span aria-hidden className="size-2.5 shrink-0 rounded-[3px] mt-[3px]" style={{ background: s.bg }} />{s.label}</span>
          </li>
        ))}
        {off > 0 && <li className="sc-cell bg-surface px-3.5 py-3 grid gap-1 content-start min-w-0" style={{ "--i": 4 } as React.CSSProperties}><b className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums text-disputed-deep">−{off}</b><span className="text-[12.5px] leading-[1.35] text-ink-2">upheld reports about messages</span></li>}
      </ul>
      <p className="text-[12.5px] leading-[1.5] text-ink-2 max-w-[78ch]">{verified ? <>Verified, so checks and the company&apos;s own facts count 50 together.</>
        : <>Checks and a company&apos;s own facts count for 50 at most{selfSupplied > SELF_CAP && <> (theirs add up to {selfSupplied}; 50 count)</>}{r3 && <>; a verified company starts there ({individual ? "its identity check passed" : "a person check and the company check passed"})</>}.</>} The rest has to be confirmed by other companies. Vouches never count{parts.some((p) => p.key === "conduct") && <>; a report about a message takes {CONDUCT.each} off only once a person on Pantara upholds it</>}.</p>
    </div>
  );
}

/** One part as a row of one list (2026-11-28): its name, the step that raises it, its points over a slim bar of its ceiling; opened, the
 *  facts behind it, the checks and jobs it counted, and how it counts. The colour is the part's own square, never a rule round a card. */
function PartRow({ p, self, rows, head: Head, i = 0 }: { p: Part; self: boolean; rows?: ReactNode; head: "h3" | "h4"; /** its place in the list, for the order its bar fills in */ i?: number }) {
  const pct = Math.round((Math.abs(p.pts) / p.of) * 100);
  const next = p.next && (self ? p.next.what : p.next.what.replace(/\byou have\b/, "they have").replace(/\byour\b/, "their"));
  const said = next ? null : p.facts.length === 0 ? `Up to ${p.of} points.` : p.nextNote ?? (p.pts >= p.of ? "Full." : "Nothing more raises it yet.");
  return (
    <li className="min-w-0">
      <details className="group/part">
        <summary className="list-none cursor-pointer [&::-webkit-details-marker]:hidden grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_200px_auto] items-center gap-x-5 gap-y-2.5 px-4 md:px-5 py-4 transition-colors hover:bg-[color:var(--tint-brand)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink">
          <span className="grid gap-1 min-w-0">
            <Head className="flex items-center gap-2 text-[15px] font-[650] leading-snug text-ink"><span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: p.hue }} />{p.name}</Head>
            <span className="pl-[18px] text-[13px] leading-[1.4] text-ink-2">{next ? <>{p.next!.gain > 0 && <b className="font-semibold text-verified-deep">{plus(p.next!.gain)} </b>}{p.next!.gain > 0 ? "with: " : "Raised by: "}{next}</> : said}</span>
          </span>
          <span className="col-span-2 sm:col-span-1 row-start-2 sm:row-start-auto grid gap-1.5 pl-[18px] sm:pl-0">
            <span className="text-[12.5px] text-ink-3 whitespace-nowrap"><b className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] text-ink tabular-nums"><CountFigure text={String(p.pts)} ms={900} /></b>{p.key === "conduct" ? ` of at most −${p.of} points` : ` of ${p.of} points`}</span>
            <span aria-hidden className="h-1.5 rounded-full bg-sunk overflow-hidden"><span className="grow-x block h-full rounded-full" style={{ width: `${pct}%`, background: p.hue, "--i": i + 6 } as React.CSSProperties} /></span>
          </span>
          <span aria-hidden className="row-start-1 col-start-2 sm:col-start-3 grid place-items-center size-8 rounded-full text-ink-3 transition-transform group-open/part:rotate-90 motion-reduce:transition-none"><Icon name="chevron" size={14} /></span>
        </summary>
        <div className="sc-open grid gap-3 px-4 md:px-5 pb-5 pl-[34px] md:pl-[38px] text-[13px] min-w-0">
          {p.facts.length > 0 && <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5">
            {p.facts.map((f) => <li key={f.label} className="flex gap-2 items-start min-w-0"><span aria-hidden className={`size-4 rounded-[5px] grid place-items-center shrink-0 mt-[1px] ${f.ok ? "bg-verified-room text-verified-deep" : "border border-line"}`}>{f.ok && <Icon name="check" size={10} />}</span><span className={f.ok ? "" : "text-ink-2"}><span className="sr-only">{f.ok ? "Done: " : "Not yet: "}</span>{f.label}</span></li>)}
          </ul>}
          {rows}
          {next && p.nextNote && <p className="text-ink-2">{p.nextNote}</p>}
          <p className="text-[12.5px] leading-[1.5] text-ink-2 max-w-[72ch]"><b className="font-semibold text-ink">How it counts.</b> {p.earns}</p>
        </div>
      </details>
    </li>
  );
}

/** The explainer under the hero: the sum, the four parts, and for one's own record what to do next. */
export function ScoreExplained({ r, tz, own, live, level = 2 }: { r: RecordView; tz: Fmt | string; own: boolean; /** for one's own record before its first count: score.ts run now, so the steps to raise it show from day one */ live?: Components;
  /** 3 inside a room that has its own title (Settings · Trust Score): the head in the body face, the cards' heads one step down */ level?: 2 | 3 }) {
  if (!r.score) return null;
  // the company shows the figure alone (0047): say so once, rather than leave the reader wondering where the parts went
  if (!r.score.components) return <p className="rounded-[18px] border border-line p-4 text-[13.5px] text-ink-2">{r.company.name} shows its Trust Score, {r.score.value} out of 100, but not how it is made.</p>;
  const stored = scoreParts(r.score.components, r.company.kind);
  const { parts, selfSupplied, counted, r3, verified } = stored;
  const steps = !counted && own && live ? scoreParts(live, r.company.kind).steps : stored.steps;
  const self = r.viewerKind === "self";
  const shownSteps = own ? steps.slice(0, RAISE_SHOWN) : [];
  const head = level === 3 ? "h4" : "h3";
  return (
    // a container, so the raise list stands beside the parts only where the section itself is wide (the record), not in Settings' column
    <section id="score" className="@container grid gap-4 scroll-mt-6 min-w-0" aria-labelledby="score-h">
      <H level={level} sub={self ? "Out of 100, from your record only. Nobody can type into it, you included." : "Out of 100, from the record only. Nobody can type into it, the company included."}><span id="score-h">How the score of {r.score.value} is made</span></H>
      <Play className={shownSteps.length ? "grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_300px] items-start" : "grid gap-4"}>
        <div className="grid gap-4 min-w-0">
          <div className="rounded-[20px] bg-surface border border-line p-4 md:p-6 grid gap-3"><Sum parts={parts} score={r.score.value} selfSupplied={selfSupplied} r3={r3} verified={verified} individual={r.company.kind === "individual"} />{!counted && <p className="text-[13px] font-semibold">Not counted yet. It is first worked out when something that can move it happens: a confirmed job, a check passed, or a change to the record.</p>}</div>
          {/* the parts as one list cut by hairlines: each row says its points and its next step; opened, what is behind them */}
          <section aria-label="Each part of the score" className="grid gap-2 min-w-0">
            <p className="px-1 text-[13px] text-ink-2">Each part, with what would raise it. Open one to see what counted.</p>
            <ul className="rounded-[20px] bg-surface border border-line overflow-hidden divide-y divide-line-2">{parts.map((p, i) => <PartRow key={p.key} p={p} i={i} self={self} head={head} rows={r.scoreTrace && <TraceRows part={p.key} t={r.scoreTrace} tz={tz} />} />)}</ul>
          </section>
        </div>
        {shownSteps.length > 0 && <RaiseList steps={shownSteps} head={head} />}
      </Play>
      <Moves r={r} tz={tz} limit={own ? 3 : 4} compact head={head} />
    </section>
  );
}

const CHECK = { email: "Email confirmed", person: "Person identity check passed", entity: "Company check passed" } as const;
const weight = (k: number) => (k === 1 ? "counts in full" : `counts 1/${k}, the ${k}${k === 2 ? "nd" : k === 3 ? "rd" : "th"} for this client`);
function JobRef({ j }: { j: TraceJob }) {
  if (!j) return <span className="text-ink-2">A private job</span>;
  return <><Link className="font-semibold underline" href={`/jobs/${j.code}`}>{j.title}</Link>{j.other && <> · <Link className="underline" href={`/record/${j.other.handle}`}><Faced face={j.other.face}>{j.other.name}</Faced></Link></>}</>;
}
/** The rows behind a part's points (SPEC l.56): which checks and when, which jobs and how much each counts, which were late or failed. */
function TraceRows({ part, t, tz }: { part: Part["key"]; t: ScoreTrace; tz: Fmt | string }) {
  const li = "flex flex-wrap gap-x-1.5 min-w-0 [overflow-wrap:anywhere]";
  const more = (n: number, shown: number) => n > shown && <li className="text-ink-2">and {n - shown} earlier</li>;
  if (part === "identity") {
    const rows = [...(t.email ? [{ kind: "email" as const, at: t.email }] : []), ...t.checks.map((c) => ({ kind: c.kind as keyof typeof CHECK, at: c.at }))];
    return rows.length > 0 && <ul className="grid gap-1 text-[12px] text-ink-2">{rows.map((x, i) => <li key={i}>{CHECK[x.kind] ?? x.kind}{x.at && <> · {fmtDate(x.at, tz)}</>}</li>)}</ul>;
  }
  if (part === "delivery" && t.delivery.length + t.failures.length > 0) return (
    <details className="text-[12px]"><summary className="cursor-pointer font-semibold">The jobs behind it ({t.counts.delivery + t.counts.failures})</summary>
      <ul className="grid gap-1 mt-1.5">
        {t.delivery.map((x, i) => <li key={i} className={li}><JobRef j={x.job} /><span className="text-ink-2">· {x.job ? <>{x.counted ? weight(x.k) : "not counted: the client is not verified"}{x.at && <> · {fmtDate(x.at, tz)}</>}</> : <>{x.counted ? "counted" : "not counted: the client is not verified"}{x.month && <> · {fmtMonth(x.month, tz)}</>}</>}</span></li>)}
        {more(t.counts.delivery, t.delivery.length)}
        {t.failures.map((x, i) => <li key={`f${i}`} className={li}><JobRef j={x.job} /><span className="text-disputed-deep">· {x.why}, counted against{x.at ? <> · {fmtDate(x.at, tz)}</> : x.month && <> · {fmtMonth(x.month, tz)}</>}</span></li>)}
        {more(t.counts.failures, t.failures.length)}
      </ul></details>);
  if (part === "paying" && t.paying.length > 0) return (
    <details className="text-[12px]"><summary className="cursor-pointer font-semibold">The jobs behind it ({t.counts.paying})</summary>
      <ul className="grid gap-1 mt-1.5">
        {t.paying.map((x, i) => <li key={i} className={li}><JobRef j={x.job} /><span className="text-ink-2">· {x.onTime ? "paid within 3 days" : "not paid within 3 days"}{x.at ? <> · confirmed {fmtDate(x.at, tz)}</> : x.month && <> · {fmtMonth(x.month, tz)}</>}</span></li>)}
        {more(t.counts.paying, t.paying.length)}
      </ul></details>);
  if (part === "conduct" && t.conduct.length > 0) return (
    <ul className="grid gap-1 text-[12px] text-ink-2">
      {t.conduct.map((x) => <li key={x.reportId} className={li}>A report about a message, upheld {fmtDate(x.at, tz)} · counts until {fmtDate(new Date(+x.at + CONDUCT.days * 86400_000), tz)} · <Link className="underline" href={`/help?appeal=${x.reportId}#appeal`}>appeal it from Help</Link></li>)}
    </ul>);
  return null;
}

/** What to do next, flat (2026-11-27): one list cut by hairlines, each step's points as a green tile, what it takes, and its door. */
function RaiseList({ steps, head: Head }: { steps: (Step & { part: string })[]; head: "h3" | "h4" }) {
  return (
    <section className="rounded-[20px] bg-surface border border-line p-4 md:p-5 grid gap-3 content-start order-first @4xl:order-none" aria-labelledby="raise-h">
      <Head id="raise-h" className="text-[15px] font-[650] leading-snug text-ink">Raise your score</Head>
      <ol className="grid gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {steps.map((s, i) => (
          <li key={s.what} className="bg-surface p-3.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2.5 items-start">
            <span style={{ "--i": i * 3 + 12 } as React.CSSProperties} className="pop grid place-items-center min-w-[46px] h-8 px-2 rounded-[10px] bg-verified-room text-verified-deep font-display font-[800] text-[16px] leading-none tabular-nums">{plus(s.gain)}</span>
            <div className="grid gap-0.5 min-w-0"><span className="text-[13.5px] font-semibold leading-[1.35]">{s.what}</span><span className="text-[12.5px] text-ink-2">{s.part}</span></div>
            <div className="col-start-2"><ButtonLink href={s.href} tone="line" size="sm">{s.act}</ButtonLink></div>
          </li>
        ))}
      </ol>
      <p className="text-[12.5px] text-ink-2 leading-[1.45]">Points as the score counts them today. A vouch adds none.</p>
    </section>
  );
}

const asCounted = (c: Components) => { const v = scoreSplit(c); return { identity: v.checked, profile: v.said, delivery: v.delivery, paying: v.paying, conduct: v.conduct }; };

/** What moved it: each change, by how much, which part, and the event that caused it; newest first. */
export function Moves({ r, tz, limit, compact = false, head: Head = "h3" }: { r: RecordView; tz: Fmt | string; limit?: number; compact?: boolean; head?: "h3" | "h4" }) {
  const h = r.scoreHistory;
  if (!r.score || h.length === 0) return compact ? null : <p className="text-[13px] text-ink-2">It has not moved yet. The first confirmed job, check or profile fact writes the first change.</p>;
  const rows = h.slice(0, limit ?? h.length).map((x, i) => {
    const prev = h[i + 1];
    // checks and facts as they counted, not as supplied: once verified they count 50, which a raw points difference never showed (rules 3)
    const [now, was] = [asCounted(x.components), prev ? asCounted(prev.components) : null];
    const parts = (["identity", "profile", "delivery", "paying", "conduct"] as const).map((k) => ({ k, d: now[k] - (was?.[k] ?? 0) })).filter((p) => p.d !== 0);
    const lifted = !!x.components.identity?.verified && !prev?.components.identity?.verified && !!prev;
    return { ...x, delta: x.score - (prev?.score ?? 0), parts, lifted, first: i === h.length - 1 && h.length < 60 }; // recordFor reads the newest 60
  });
  const NAME = { identity: "who they are", profile: "what the record says", delivery: "work confirmed", paying: "paying", conduct: "reports about messages" } as const;
  const onWall = new Set(r.deliveries.map((d) => d.code));
  return (
    <div className={compact ? "grid gap-2" : "grid gap-3"}>
      {compact && <div className="flex items-baseline justify-between gap-3 flex-wrap"><Head className="text-[15px] font-[650] leading-snug text-ink">What moved it lately</Head><Link className="text-[13px] font-semibold hover:underline" href={`/record/${r.company.handle}/history`}>Every change ({h.length})</Link></div>}
      {/* one list cut by hairlines (2026-11-27), not a stack of lifted cards */}
      <ol className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {rows.map((x, i) => (
          <li key={i} className="bg-surface px-4 py-3 grid grid-cols-[48px_1fr] sm:grid-cols-[56px_1fr_auto] gap-x-3 gap-y-0.5 items-center">
            <span className="font-display font-[800] text-[18px] leading-none" style={{ color: x.delta > 0 ? "var(--color-verified-deep)" : x.delta < 0 ? "var(--color-disputed-deep)" : "var(--color-ink-2)" }}>{plus(x.delta)}</span>
            <span className="text-[13px] min-w-0">
              {/* the first count holds everything on the record until then; the event only set it off, so the points are not credited to it (walkthrough B6) */}
              {x.first ? <><b>The first count</b><span className="text-ink-2"> · everything on the record until then{x.cause_name && <>, worked out when this came in: {causeFor(x.cause_name, x.cause_data, r.company.id)}</>}</span></>
                : <b>{x.cause_name ? causeFor(x.cause_name, x.cause_data, r.company.id, x.cause_own) : x.components.recomputed ? `recounted under a rule change: ${x.components.recomputed}` : "recounted"}</b>}
              {x.parts.length > 0 && <span className="text-ink-2"> · {x.parts.map((p) => `${NAME[p.k]} ${plus(p.d)}${p.k === "identity" && x.lifted ? ": verified, so checks and facts count 50" : ""}`).join(", ")}</span>}
              {/* the job behind a change is named wherever the reader may see it on the wall, not only to the company itself (26 C-27) */}
              {(() => { const code = (x.cause_data as { code?: string } | null)?.code; return code && (r.viewerKind === "self" || onWall.has(code)) ? <span className="text-[12.5px] text-ink-2"> · <Link className="underline whitespace-nowrap" href={`/jobs/${code}`}>Open the job</Link></span> : null; })()}
            </span>
            <span className="col-start-2 sm:col-start-auto text-[12px] text-ink-2 whitespace-nowrap">to <b className="text-ink">{x.score}</b> · {fmtDate(x.at, tz)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
