// The score, explained where it is shown (design/04 §The score; design/21): four parts, each its points out of its ceiling, what
// earns it in plain words and the one thing that would raise it; for the record's own company a short list of what to do next,
// ranked by points; and what moved it. Every figure comes from score_components as score.ts wrote them. The only arithmetic here
// is "what the next step would add", which reruns score.ts's own formula one step ahead and never feeds the score itself.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { betaQuantile } from "@/core/stats";
import { H, Label } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { scoreSplit, type Components } from "../../score";
import type { RecordView } from "../../queries";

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
};
/** A cause with no entry above still reads as words: "company.fields_changed" → "company fields changed", never the raw code. */
export const causeWords = (name: string) => CAUSE[name] ?? name.replace(/[._]/g, " ");
/** The cause as this record saw it: a confirmed job this company posted moves paying, not delivery, so it is never told as work
 *  confirmed for them beside "0 confirmed jobs" (26 V-14). */
export function causeFor(name: string, data: unknown, companyId: string): string {
  const d = (data ?? {}) as { posterCompanyId?: string; holderCompanyId?: string };
  if ((name === "job.confirmed" || name === "job.paid") && d.posterCompanyId === companyId) return name === "job.paid" ? "a job they posted, settled" : "a job they posted, confirmed by both sides";
  if (name === "job.confirmed" && d.holderCompanyId === companyId) return "a job they did, confirmed by both sides";
  return causeWords(name);
}

type Step = { what: string; gain: number; href: string; act: string; effort?: number };
export type Part = { key: "identity" | "profile" | "delivery" | "paying"; name: string; pts: number; of: number; hue: string; earns: string; facts: { label: string; ok: boolean }[]; next: Step | null; nextNote?: string };

const GROUNDS: { key: keyof Components["profile"]["grounds"]; label: string; act: string; href: string }[] = [
  { key: "description", label: "A description of 40 characters or more", act: "Write a description", href: "/settings#company" },
  { key: "location", label: "A location", act: "Add a location", href: "/settings#company" },
  { key: "fields", label: "Fields of work", act: "Pick your fields", href: "/settings#company" },
  { key: "licence", label: "A licence confirmed by somebody outside the company", act: "Declare a licence", href: "/settings#record" },
  { key: "document", label: "A document attached", act: "Attach a document", href: "/settings#record" },
  { key: "personal_profile", label: "A personal profile shown with the record", act: "Write and attach your profile", href: "/settings#account" },
];

/** The four parts, each with its facts and every step that would raise it, ranked; `next` is the best of them. */
export function scoreParts(c: Components, kind: string): { parts: Part[]; steps: (Step & { part: string })[]; selfSupplied: number; counted: boolean } {
  const counted = !!c.identity; // a company nothing has moved yet has no components stored; its facts are not known here
  const id = c.identity ?? { points: 0, emailProven: false, identityPassed: false, entityPassed: false };
  const pr = c.profile ?? { points: 0, grounds: {} as Components["profile"]["grounds"] };
  const de = c.delivery ?? { points: 0, alpha: 2, beta: 2, q05: 0, confirmed: 0, failures: 0, counterparties: 0 };
  const pa = c.paying ?? { points: 0, onTime: 0, posted: 0 };
  const selfSupplied = id.points + pr.points;
  const capped = (g: number) => Math.min(SELF_CAP, selfSupplied + g) - Math.min(SELF_CAP, selfSupplied); // self-supplied points stop counting at 50
  const individual = kind === "individual";

  const idSteps: Step[] = [
    !id.emailProven && { what: "Confirm the email address", gain: capped(8), href: "/verify", act: "Confirm the email" },
    !id.identityPassed && { what: individual ? "Pass the identity check" : "Pass a person identity check", gain: capped(individual ? 12 : 6), href: "/settings#verification", act: "Start the check" },
    !individual && !id.entityPassed && { what: "Pass the company check", gain: capped(6), href: "/settings#verification", act: "Start the check" },
  ].filter((s): s is Step => !!s);
  const prSteps: Step[] = GROUNDS.filter((g) => !pr.grounds?.[g.key]).map((g) => ({ what: g.label, gain: capped(5), href: g.href, act: g.act }));

  // delivery: one more job confirmed by a company not yet worked with adds 1 to α; say how many such jobs the next point takes
  let more = 1; while (more < 25 && deliveryFor(de.alpha + more, de.beta) <= de.points) more++;
  const deGain = deliveryFor(de.alpha + more, de.beta) - de.points;
  const deStep: Step | null = de.points >= 50 ? null : { what: more === 1 ? "One more job confirmed by a company you have not worked with" : `${more} more jobs confirmed, each by a company you have not worked with`, gain: deGain, href: "/market", act: "Find work", effort: more };

  // paying: on-time releases over confirmed jobs posted, from the third
  let paStep: Step | null = null;
  if (pa.posted < 3) { const need = 3 - pa.posted; paStep = { what: `${need} more of your posted jobs confirmed, and paid within 3 days of confirming`, gain: Math.round(25 * (pa.onTime + need) / 3), href: "/jobs/new", act: "Post a job", effort: need }; }
  else if (pa.onTime < pa.posted) paStep = { what: "Pay the next confirmed job within 3 days", gain: Math.round(25 * (pa.onTime + 1) / (pa.posted + 1)) - pa.points, href: "/work?side=issued", act: "See what you owe" };

  const parts: Part[] = [
    { key: "identity", name: "Who they are", pts: id.points, of: 20, hue: "var(--color-d-in)", earns: individual ? "8 for a confirmed email, 12 for a passed identity check." : "8 for a confirmed email, 6 for a person check, 6 for a company check.",
      facts: [{ label: "Email confirmed", ok: id.emailProven }, { label: individual ? "Identity checked" : "A person checked", ok: id.identityPassed }, ...(individual ? [] : [{ label: "Company checked", ok: id.entityPassed }])], next: idSteps[0] ?? null },
    { key: "profile", name: "What the record says", pts: pr.points, of: 30, hue: "var(--color-d-in)", earns: "5 for each of six facts on the record.",
      facts: GROUNDS.map((g) => ({ label: g.label, ok: !!pr.grounds?.[g.key] })), next: prSteps[0] ?? null },
    { key: "delivery", name: "Work others confirmed", pts: de.points, of: 50, hue: "var(--color-verified-deep)", earns: "Jobs the paying company ticked as done. It reads the cautious end, so many clients count more than many jobs for one.",
      facts: [{ label: `${de.confirmed} confirmed ${de.confirmed === 1 ? "job" : "jobs"}, for ${de.counterparties} ${de.counterparties === 1 ? "company" : "companies"}`, ok: de.confirmed > 0 }, { label: de.failures ? `${de.failures} handed back or lost a dispute, each counted in full against` : "None handed back or lost", ok: de.failures === 0 }], next: deStep,
      nextNote: "A repeat client's 2nd job counts half, the 3rd a third." },
    { key: "paying", name: "Paying on time", pts: pa.points, of: 25, hue: "var(--color-gold)", earns: "Share of confirmed jobs they posted whose money was released within 3 days. Counts from the third.",
      // under three it scores nothing, and says so beside the count, so "0 points" never reads against "2 of 2 paid on time" (26 V-14)
      facts: [{ label: pa.posted ? `${pa.onTime} of ${pa.posted} posted ${pa.posted === 1 ? "job" : "jobs"} paid on time${pa.posted < 3 ? `; it scores from the third (${3 - pa.posted} to go)` : ""}` : "No posted job confirmed yet", ok: pa.posted >= 3 && pa.onTime === pa.posted }], next: paStep },
  ];
  const steps = [...idSteps.map((s) => ({ ...s, part: "Who they are" })), ...prSteps.map((s) => ({ ...s, part: "What the record says" })), ...(deStep ? [{ ...deStep, part: "Work others confirmed" }] : []), ...(paStep ? [{ ...paStep, part: "Paying on time" }] : [])]
    .filter((s) => s.gain > 0).sort((a, z) => z.gain / (z.effort ?? 1) - a.gain / (a.effort ?? 1)); // points per job it takes first
  if (!counted) return { parts: parts.map((p) => ({ ...p, facts: [], next: null, nextNote: undefined })), steps: [], selfSupplied, counted };
  return { parts, steps, selfSupplied, counted };
}

const RAISE_SHOWN = 4;
const plus = (n: number) => (n > 0 ? `+${n}` : String(n));

/** One bar of 100: checks others made, what they said about themselves (the two counted to 50), work others confirmed, paying, and what
 *  is not earned yet. The split is scoreSplit(), the one the credential prints (26 C-8). */
function Sum({ parts, score, selfSupplied }: { parts: Part[]; score: number; selfSupplied: number }) {
  const pts = (k: string) => parts.find((p) => p.key === k)!.pts;
  const { checked, said, delivery, paying } = scoreSplit({ identity: { points: pts("identity") } as Components["identity"], profile: { points: pts("profile") } as Components["profile"], delivery: { points: pts("delivery") } as Components["delivery"], paying: { points: pts("paying") } as Components["paying"] });
  const segs = [{ n: checked, label: "checked by others (email, identity)", bg: "var(--color-d-in-deep)", fg: "var(--color-d-in-deep)" }, { n: said, label: "said about themselves", bg: "var(--color-d-in)", fg: "var(--color-d-in-deep)" }, { n: delivery, label: "work others confirmed", bg: "var(--color-verified-deep)", fg: "var(--color-verified-deep)" }, { n: paying, label: "paying on time", bg: "var(--color-gold)", fg: "var(--color-gold-deep)" }];
  return (
    <div className="grid gap-2.5">
      <div className="relative h-4 rounded-full bg-sunk overflow-hidden flex" role="img" aria-label={`${checked} checked by others, ${said} said about themselves, ${delivery} work others confirmed, ${paying} paying on time: ${score} of 100`}>
        {segs.map((s) => s.n > 0 && <div key={s.label} style={{ width: `${s.n}%`, background: s.bg }} className="h-full border-r-2 border-surface last:border-r-0" />)}
        <span aria-hidden className="absolute top-0 bottom-0 left-1/2 w-[2px] bg-ink" />
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
        {segs.map((s, i) => <span key={s.label} className="flex items-baseline gap-1.5">{i > 0 && <span aria-hidden className="text-ink-2">+</span>}<span aria-hidden className="w-2.5 h-2.5 rounded-[3px] self-center" style={{ background: s.bg }} /><b className="font-display font-[800] text-[18px]" style={{ color: s.fg }}>{s.n}</b>{s.label}</span>)}
        <span className="flex items-baseline gap-1.5"><span aria-hidden className="text-ink-2">=</span><b className="font-display font-[800] text-[18px]">{score}</b>of 100</span>
      </div>
      <p className="text-[12.5px] text-ink-2">The line at 50 is the most that checks and a company&apos;s own facts can count for together{selfSupplied > SELF_CAP && <> (theirs add up to {selfSupplied}; 50 count)</>}. The rest has to be confirmed by other companies. Vouches never count.</p>
    </div>
  );
}

function PartCard({ p, self, listed }: { p: Part; self: boolean; listed: boolean }) {
  const pct = Math.round((p.pts / p.of) * 100);
  return (
    <div className="rounded-[20px] bg-surface p-5 grid gap-3 content-start min-w-0" style={{ boxShadow: `inset 4px 0 0 ${p.hue}` }}>
      {/* wraps rather than overflows: in a narrow column (Settings · Trust Score) "15 of 30 points" ran out of the card */}
      <div className="flex items-baseline justify-between gap-x-2 gap-y-1 flex-wrap">
        <h3 className="font-display font-[800] text-[17px] tracking-[-0.02em]">{p.name}</h3>
        <span className="font-display font-[800] text-[26px] tracking-[-0.03em] leading-none whitespace-nowrap">{p.pts}<span className="text-[14px] text-ink-3"> of {p.of} points</span></span>
      </div>
      <div className="h-1.5 rounded-full bg-sunk overflow-hidden" aria-hidden><div className="h-full rounded-full" style={{ width: `${pct}%`, background: p.hue }} /></div>
      <p className="text-[13px] text-ink-2 leading-[1.45]">{p.earns}</p>
      {p.facts.length > 0 && <ul className="grid gap-1 text-[12.5px]">
        {p.facts.map((f) => <li key={f.label} className="flex gap-2 items-start"><span aria-hidden className="w-4 h-4 rounded-full grid place-items-center text-[10px] font-bold shrink-0 mt-[1px]" style={f.ok ? { background: "var(--color-verified-room)", color: "var(--color-verified-deep)" } : { background: "var(--color-sunk)", color: "var(--color-ink-3)" }}>{f.ok ? "✓" : "–"}</span><span className={f.ok ? "" : "text-ink-2"}><span className="sr-only">{f.ok ? "Done: " : "Not yet: "}</span>{f.label}</span></li>)}
      </ul>}
      <div className="border-t border-line pt-2.5 text-[12.5px] leading-[1.45]">
        {!p.next && p.facts.length === 0 ? <span className="text-ink-2">Up to {p.of} points.</span> : listed ? <a href="#raise-h" className="font-semibold hover:underline">{plus(p.next!.gain)} within reach: see Raise your score</a>
          : p.next ? <><span className="font-semibold">{p.next.gain > 0 ? <>{plus(p.next.gain)} with: </> : "Raised by: "}</span>{self ? p.next.what : p.next.what.replace(/\byou have\b/, "they have").replace(/\byour\b/, "their")}.{p.nextNote && <span className="block text-ink-2 mt-0.5">{p.nextNote}</span>}</>
          : <span className="text-ink-2">{p.pts >= p.of ? "Full." : "Nothing more raises it yet."}</span>}
      </div>
    </div>
  );
}

/** The explainer under the hero: the sum, the four parts, and for one's own record what to do next. */
export function ScoreExplained({ r, tz, own, live }: { r: RecordView; tz: Fmt | string; own: boolean; /** for one's own record before its first count: score.ts run now, so the steps to raise it show from day one */ live?: Components }) {
  if (!r.score) return null;
  // the company shows the figure alone (0047): say so once, rather than leave the reader wondering where the parts went
  if (!r.score.components) return <p className="rounded-[20px] bg-surface p-4 text-[13.5px] text-ink-2">{r.company.name} shows its Trust Score, {r.score.value} out of 100, but not how it is made.</p>;
  const stored = scoreParts(r.score.components, r.company.kind);
  const { parts, selfSupplied, counted } = stored;
  const steps = !counted && own && live ? scoreParts(live, r.company.kind).steps : stored.steps;
  const self = r.viewerKind === "self";
  const shownSteps = own ? steps.slice(0, RAISE_SHOWN) : [];
  return (
    <section id="score" className="grid gap-4 scroll-mt-6" aria-labelledby="score-h">
      <H sub={self ? "Out of 100, from your record only. Nobody can type into it, you included." : "Out of 100, from the record only. Nobody can type into it, the company included."}><span id="score-h">How the score of {r.score.value} is made</span></H>
      <div className={shownSteps.length ? "grid gap-4 lg:grid-cols-[1fr_320px] items-start" : "grid gap-4"}>
        <div className="grid gap-4 min-w-0">
          <div className="rounded-[20px] bg-surface p-5 md:p-6 grid gap-3"><Sum parts={parts} score={r.score.value} selfSupplied={selfSupplied} />{!counted && <p className="text-[13px] font-semibold">Not counted yet. It is first worked out when something that can move it happens: a confirmed job, a check passed, or a change to the record.</p>}</div>
          <div className="grid sm:grid-cols-2 gap-3">{parts.map((p) => <PartCard key={p.key} p={p} self={self} listed={!!p.next && shownSteps.some((s) => s.what === p.next!.what)} />)}</div>
        </div>
        {shownSteps.length > 0 && <RaiseList steps={shownSteps} />}
      </div>
      <Moves r={r} tz={tz} limit={own ? 3 : 4} compact />
    </section>
  );
}

function RaiseList({ steps }: { steps: (Step & { part: string })[] }) {
  return (
    <section className="rounded-[20px] p-5 grid gap-3 content-start order-first lg:order-none" style={{ background: "var(--color-brand-soft)" }} aria-labelledby="raise-h">
      <div><Label tone="var(--color-brand-ink)">Your next points</Label><h3 id="raise-h" className="font-display font-[800] text-[20px] tracking-[-0.03em] mt-1">Raise your score</h3></div>
      <ol className="grid gap-2.5">
        {steps.map((s) => (
          <li key={s.what} className="rounded-[14px] bg-surface p-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 items-start">
            <span className="font-display font-[800] text-[20px] leading-none text-verified-deep">{plus(s.gain)}</span>
            <div className="grid gap-0.5 min-w-0"><span className="text-[13px] font-semibold leading-[1.35]">{s.what}</span><span className="text-[11.5px] text-ink-2">{s.part}</span></div>
            <div className="col-start-2"><ButtonLink href={s.href} tone="line" size="sm">{s.act}</ButtonLink></div>
          </li>
        ))}
      </ol>
      <p className="text-[12px] text-ink-2 leading-[1.45]">Points as the score counts them today. A vouch adds none.</p>
    </section>
  );
}

/** What moved it: each change, by how much, which part, and the event that caused it; newest first. */
export function Moves({ r, tz, limit, compact = false }: { r: RecordView; tz: Fmt | string; limit?: number; compact?: boolean }) {
  const h = r.scoreHistory;
  if (!r.score || h.length === 0) return compact ? null : <p className="text-[13px] text-ink-2">It has not moved yet. The first confirmed job, check or profile fact writes the first change.</p>;
  const rows = h.slice(0, limit ?? h.length).map((x, i) => {
    const prev = h[i + 1];
    const parts = (["identity", "profile", "delivery", "paying"] as const).map((k) => ({ k, d: (x.components[k]?.points ?? 0) - (prev?.components[k]?.points ?? 0) })).filter((p) => p.d !== 0);
    return { ...x, delta: x.score - (prev?.score ?? 0), parts, first: i === h.length - 1 && h.length < 60 }; // recordFor reads the newest 60
  });
  const NAME = { identity: "who they are", profile: "what the record says", delivery: "work confirmed", paying: "paying" } as const;
  const onWall = new Set(r.deliveries.map((d) => d.code));
  return (
    <div className={compact ? "grid gap-2" : "grid gap-3"}>
      {compact && <div className="flex items-baseline justify-between gap-3 flex-wrap"><h3 className="font-display font-[800] text-[17px] tracking-[-0.02em]">What moved it lately</h3><Link className="text-[13px] font-semibold hover:underline" href={`/record/${r.company.handle}/history`}>Every change ({h.length}) →</Link></div>}
      <ol className="grid gap-1.5">
        {rows.map((x, i) => (
          <li key={i} className="rounded-[14px] bg-surface px-4 py-2.5 grid grid-cols-[48px_1fr] sm:grid-cols-[56px_1fr_auto] gap-x-3 gap-y-0.5 items-center">
            <span className="font-display font-[800] text-[18px] leading-none" style={{ color: x.delta > 0 ? "var(--color-verified-deep)" : x.delta < 0 ? "var(--color-disputed-deep)" : "var(--color-ink-2)" }}>{plus(x.delta)}</span>
            <span className="text-[13px] min-w-0">
              {/* the first count holds everything on the record until then; the event only set it off, so the points are not credited to it (walkthrough B6) */}
              {x.first ? <><b>The first count</b><span className="text-ink-2"> · everything on the record until then{x.cause_name && <>, worked out when this came in: {causeFor(x.cause_name, x.cause_data, r.company.id)}</>}</span></>
                : <b>{x.cause_name ? causeFor(x.cause_name, x.cause_data, r.company.id) : x.components.recomputed ? `recounted under a rule change: ${x.components.recomputed}` : "recounted"}</b>}
              {x.parts.length > 0 && <span className="text-ink-2"> · {x.parts.map((p) => `${NAME[p.k]} ${plus(p.d)}`).join(", ")}</span>}
              {/* the job behind a change is named wherever the reader may see it on the wall, not only to the company itself (26 C-27) */}
              {(() => { const code = (x.cause_data as { code?: string } | null)?.code; return code && (r.viewerKind === "self" || onWall.has(code)) ? <span className="font-mono text-[12px] text-ink-2"> · <Link className="underline" href={`/jobs/${code}`}>{code}</Link></span> : null; })()}
            </span>
            <span className="col-start-2 sm:col-start-auto text-[12px] text-ink-2 whitespace-nowrap">to <b className="text-ink">{x.score}</b> · {fmtDate(x.at, tz)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
