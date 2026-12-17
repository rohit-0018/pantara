import { OG_IMAGES } from "@/core/og";
import Link from "next/link";
import Form from "next/form";
import { fmtDate } from "@/core/when";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { ticketsOf } from "@/modules/support/queries";
import { Room, Field, Input, Textarea, Pill, Mono } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { openTicketAction } from "@/app/_actions/support";
import { appealAction } from "@/app/_actions/moderation";
import { myCases, suspendedToAppeal, caseCompanyOf } from "@/modules/moderation/queries";
import type { Actor } from "@/core/session";
import { stateWord } from "@/ui/labels";
import { shortRef } from "@/core/ids";
import { readParams } from "@/core/params";
import "./help.css";
import { TourButton } from "@/modules/accounts/ui/tour/TourButton";

export const metadata = { title: "Help", description: "Answers about codes, money, scores and accepting work on Pantara, and a way to reach a person.", openGraph: { images: OG_IMAGES, title: "Help · Pantara", description: "Answers about codes, money, scores and accepting work on Pantara, and a way to reach a person.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

// The common problems by topic (Rohit, 2026-10-17: the flat list of ten read as "ordinary"). Each answer is a line, with the place to go.
const TOPICS: { name: string; hue: string; items: [string, string, string?][] }[] = [
  { name: "Signing in and your account", hue: "#6d4bff", items: [
    ["I never got the code", "Codes arrive within a minute and last ten. Press \"Send a new code\" on the confirm page; check the address shown there is right.", "/verify"],
    ["Somebody signed in that was not me", "Settings → Sign-in and devices: end that device, then change your password. Changing it signs every other device out.", "/settings#security"],
    ["The terms changed and I cannot act", "Read the new version on Terms and accept it there; reading never needs it.", "/promises"],
  ] },
  { name: "Posting and taking work", hue: "#ff5a36", items: [
    ["I cannot post or accept", "Acting needs a confirmed email address. The top bar tells you when it is not.", "/verify"],
    ["I cannot accept this job", "Accepting needs a passed identity check (Settings → Verification) and, for some fields, a confirmed licence. The refusal names which.", "/settings#verification"],
  ] },
  { name: "Money", hue: "#1f9d6b", items: [
    ["Where is the money", "Money shows every hold with its state. It releases when both sides tick; a dispute freezes it until an operator decides. \"Being confirmed\" means the release is on your Pantara balance and an operator is confirming it.", "/money"],
    ["I was asked to pay a hold", "A job whose funds are held from acceptance or posting waits for your payment: Money → You owe lists it with the reference to quote on the transfer, or, where card payment is on, a link to pay by card.", "/money"],
  ] },
  { name: "Score, credits and errors", hue: "#e0a400", items: [
    ["My score did not move", "It moves for four things only: being checked officially (up to 25), paid work your clients ticked done once the client is verified (up to 40), lines on your card confirmed by people who can be shown to know you (up to 15), and paying on time once you have posted three jobs (up to 20). What you say about yourself never counts until something confirms it. Points come off for upheld reports, withdrawing a job after people asked to take it, cancelling after approving a worker, unpaid invoices, and vouching for something proven false. The record page names each part and the jobs behind it.", "/record"],
    ["I ran out of credits", "The assistant and the Studio spend credits. Free comes with 50 once, to try; Operator and House get theirs on the first of each month. The Plans page shows what is left, and a refusal costs nothing.", "/premium"],
    ["A page showed a code like PT-XXXXXX", "That is a fault reference. Quote it in the form on this page; it points at exactly what happened.", "#reach"],
  ] },
];

/** An appeal's outcome said as what it did, not "Decided · Upheld", which read as if the original decision stood. */
const appealOutcome = (decision: string | null) => decision === "upheld" ? "Appeal upheld: the decision is reversed" : decision === "dismissed" ? "Appeal dismissed: the decision stands" : "Appeal decided";
/** Where a report has got to, in one phrase; once appealed, the appeal's own outcome where this company made it. */
function reportStatus(r: { state: string; decision: string | null; appeal_decision?: string | null }, appeal?: { state: string; decision: string | null }): string {
  const decided = r.decision ? `${stateWord("decision", r.decision)}` : stateWord("report", "decided");
  if (r.state === "decided") return decided;
  if (r.state === "appealed") return `${decided} · appeal being looked at`;
  if (r.state === "appeal_decided") return appeal ? appealOutcome(appeal.decision) : r.appeal_decision ? `${decided}, then appealed: ${appealOutcome(r.appeal_decision).replace(/^Appeal /, "").toLowerCase()}` : `${decided}, then appealed; the appeal is decided`;
  return stateWord("report", r.state);
}

export default async function Help({ searchParams }: { searchParams: Promise<{ fault?: string; appeal?: string; for?: string; q?: string; digest?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  const mine = actor ? await ticketsOf(actor.personId, actor.email) : [];
  // a suspended company detaches its sessions, so it is found by membership; its owners appeal for it here (gap P1-8), each
  // one with its own cases and form, even while the session is on another, active company (review 23 R-1)
  const off = actor ? await suspendedToAppeal(actor.personId, actor.companyId) : [];
  const blocks: CaseCo[] = [...(actor?.companyId ? [{ id: actor.companyId, name: actor.companyName ?? "Your company", suspended: false }] : []), ...off.map((c) => ({ id: c.id, name: c.name, suspended: true }))];
  // a notification about another company's case names it (?for=): its cases show here too, read-only, so the anchor lands (24 T-4)
  const forCo = actor && sp.for && !blocks.some((b) => b.id === sp.for) ? await caseCompanyOf(actor.personId, sp.for) : null;
  if (forCo) blocks.push({ id: forCo.id, name: forCo.name, suspended: false, elsewhere: true });
  const cases = await Promise.all(blocks.map((b) => myCases(b.id)));
  const q = (sp.q ?? "").trim().toLowerCase();
  const words = q.split(/\s+/).filter((w) => w.length > 2);
  const topics = TOPICS.map((t) => ({ ...t, items: words.length ? t.items.filter(([h, a]) => words.some((w) => `${h} ${a}`.toLowerCase().includes(w))) : t.items })).filter((t) => t.items.length);
  const found = topics.reduce((n, t) => n + t.items.length, 0);
  const open = mine.filter((t) => t.state === "open").length; // answered ones are not waiting
  return (
    <div className="grid gap-6 pt-2 max-w-[1180px] w-full mx-auto">
      <section className="rounded-[32px] bg-[#1d1320] text-[#fbf9f7] px-6 py-8 md:px-10 md:py-10 grid gap-5">
        <div>
          <p className="text-[12.5px] font-semibold text-[#cfc6d6]">Help</p>
          <h1 className="font-display font-[800] text-[36px] md:text-[48px] leading-[1.02] tracking-[-0.04em] mt-2">Something is wrong</h1>
          <p className="text-[15px] text-[#e7e0ec] mt-2 max-w-[60ch]">The common problems, each answered in a line, and a person at the end of it. Answers come to your email.</p>
        </div>
        <Form action="/help" scroll={false} role="search" className="flex gap-2 max-w-[640px]">
          <label htmlFor="help-q" className="sr-only">Search help</label>
          <input id="help-q" name="q" defaultValue={sp.q ?? ""} placeholder="Describe it: code, money, score, accept…" className="flex-1 min-w-0 h-12 rounded-full bg-paper text-ink px-5 text-[15px] border border-[#9b929f]" />
          <button type="submit" className="h-12 shrink-0 rounded-full bg-brand text-[#1b1420] px-6 text-[14px] font-semibold">Search</button>
        </Form>
        <div className="flex gap-2 flex-wrap text-[13.5px]" role="group" aria-label="Other ways to get help">
          <a href="#reach" className="rounded-full bg-paper text-ink px-4 py-2 font-semibold">Write to a person</a>
          {actor && <Link href="/assistant?about=%2Fhelp" className="rounded-full border border-[#cfc6d6] px-4 py-2 font-semibold">Ask the assistant</Link>}
          {actor && <TourButton className="rounded-full border border-[#cfc6d6] px-4 py-2 font-semibold cursor-pointer" />}
          {mine.length > 0 && <a href="#yours" className="rounded-full border border-[#cfc6d6] px-4 py-2 font-semibold">Your requests{open ? ` · ${open} waiting` : ""}</a>}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
        <div className="grid gap-4">
          {q && <p className="text-[14px] px-1">{found ? <>{found} {found === 1 ? "answer" : "answers"} for “{sp.q}”. </> : <>Nothing here answers “{sp.q}”. Write to a person and they will. </>}<Link href="/help" scroll={false} className="underline">Show all</Link></p>}
          <div className="help-topics grid gap-4 md:grid-cols-2 items-start">
            {topics.map((t) => (
              <section key={t.name} aria-label={t.name} className="help-ans rounded-[24px] bg-surface overflow-hidden">
                <h2 className="px-5 pt-4 pb-2 font-display font-[800] text-[17px] tracking-[-0.02em] flex items-center gap-2"><span aria-hidden className="sec-mark" style={{ "--mark": t.hue } as React.CSSProperties} />{t.name}</h2>
                <div className="divide-y divide-line">
                  {t.items.map(([h, a, href]) => (
                    <details key={h} className="group px-5 py-3.5" open={!!q}>
                      <summary className="cursor-pointer font-semibold text-[14.5px] flex items-center justify-between gap-3 list-none [&::-webkit-details-marker]:hidden">{h}<span aria-hidden className="text-ink-3 text-[18px] leading-none group-open:rotate-45 transition-transform">+</span></summary>
                      <p className="text-[13.5px] text-ink-2 mt-2 leading-[1.55]">{a}</p>
                      {href && <a href={href} className="inline-block mt-2 text-[13px] font-semibold underline">{href.startsWith("#") ? "Write to a person" : "Go there"}</a>}
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
        {/* sticks below the sticky top bar (88px, as Settings' side columns do), not under it */}
        <Room tone="soft" id="reach" className="lg:sticky lg:top-[88px] !px-6 !py-7">
          <h2 className="font-display font-[800] text-[22px] tracking-[-0.03em]">Reach a person</h2>
          <p className="text-[13.5px] text-ink-2 mt-1">A reference comes straight back and the answer goes to your address.</p>
          <ActForm action={openTicketAction} submit="Send" tone="dark" className="mt-4 grid gap-3" follow={false}>
            <Field label="Your email"><Input name="email" type="email" required defaultValue={actor?.email ?? ""} className="bg-surface" /></Field>
            <Field label="What is it about"><Input name="subject" required maxLength={160} className="bg-surface" /></Field>
            <Field label="What happened"><Textarea name="body" required rows={4} maxLength={5000} className="bg-surface" defaultValue={sp.digest && /^[0-9a-z-]{1,40}$/i.test(sp.digest) ? `A page did not load. Error reference ${sp.digest} (no PT- code could be recorded).\n\n` : undefined /* global-error.tsx carries the digest when the fault could not be recorded (P5-9) */} /></Field>
            <Field label="Fault code, if a page showed one"><Input name="faultCode" defaultValue={sp.fault ?? ""} placeholder="PT-XXXXXX" pattern="(PT-[A-Z2-9]{6})?" className="bg-surface font-mono" /></Field>
          </ActForm>
        </Room>
      </div>

      {mine.length > 0 && (
        <section id="yours" className="grid gap-3">
          <h2 className="font-display font-[800] text-[22px] tracking-[-0.03em] px-1 flex items-center gap-2"><span aria-hidden className="sec-mark" />Your requests</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {mine.map((t) => (
              <article key={t.id} className="rounded-[20px] bg-surface p-5 text-[13.5px]">
                <div className="flex items-start justify-between gap-3">
                  <div className="font-semibold text-[14.5px]"><Mono className="whitespace-nowrap">{t.reference}</Mono> · {t.subject}</div>
                  <Pill>{stateWord("ticket", t.state)}</Pill>
                </div>
                <div className="text-ink-3 text-[12.5px] mt-1">Last change {fmtDate(t.updated_at, actor?.settings)}{t.fault_code && <> · fault <Mono className="whitespace-nowrap">{t.fault_code}</Mono></>}</div>
                {t.answers.length > 0
                  ? t.answers.map((a, i) => <p key={i} className="mt-3 rounded-[14px] bg-sunk px-4 py-3 text-ink">{a.body} <span className="block text-ink-3 text-[12px] mt-1">Pantara support · {fmtDate(a.at, actor?.settings)}</span></p>)
                  : <p className="mt-3 text-ink-2">Not answered yet. The answer comes to your email and shows here.</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {actor && blocks.map((b, i) => <Cases key={b.id} co={b} cases={cases[i]!} actor={actor} sp={sp} anchor={i === 0 ? "appeal" : `appeal-${b.id}`} named={blocks.length > 1} />)}
    </div>
  );
}

type CaseCo = { id: string; name: string; suspended: boolean; elsewhere?: boolean }; // elsewhere: a company the session is not acting as, shown for its cases only

/** One company's reports and appeals, and its appeal form. A suspended company's form names it with a hidden companyId (review 23 R-1). */
function Cases({ co, cases, actor, sp, anchor, named }: { co: CaseCo; cases: Awaited<ReturnType<typeof myCases>>; actor: Actor; sp: { appeal?: string; for?: string }; anchor: string; named: boolean }) {
  // a report can be appealed once, while it stands decided; after that its line says where the appeal got to (walkthrough B11, B18)
  const appealOf = new Map(cases.appeals.filter((a) => a.report_id).map((a) => [a.report_id!, a] as const));
  const appealable = (r: (typeof cases.reports)[number]) => r.against && r.state === "decided" && !appealOf.has(r.id);
  const against = cases.reports.some(appealable);
  const appealing = sp.appeal && (sp.for ? sp.for === co.id : !co.suspended) ? sp.appeal : null; // "Appeal it" names the company it is for
  const link = (reportId: string) => `/help?appeal=${reportId}${co.suspended ? `&for=${co.id}` : ""}#${anchor}`;
  return (
    <>
      {(cases.reports.length > 0 || cases.appeals.length > 0) && (
        <section className="grid gap-3">
          <h2 className="font-display font-[800] text-[22px] tracking-[-0.03em] px-1 flex items-center gap-2"><span aria-hidden className="sec-mark" />Reports and appeals{named && <> · {co.name}</>}</h2>
          <div className="rounded-[20px] bg-surface divide-y divide-line text-[13.5px]">
            {cases.reports.map((r) => (
              <div key={r.id} id={shortRef("RP", r.id)} className="grid gap-1 md:grid-cols-[minmax(0,1fr)_auto] md:gap-4 px-5 py-3.5 scroll-mt-20 target:bg-sunk">
                <div className="min-w-0">
                  <div className="font-semibold">{r.against ? "Decision against you" : "Report"} · <Mono>{shortRef("RP", r.id)}</Mono> · {r.kind}</div>
                  <p className="text-ink-2 break-words">{r.reason}</p>
                  {r.decision_reason && <p className="text-ink-3 mt-0.5">Operator: {r.decision_reason}</p>}
                </div>
                <div className="flex md:flex-col items-start md:items-end gap-2">
                  <Pill>{reportStatus(r, appealOf.get(r.id))}</Pill>
                  {appealable(r) && <Link className="underline font-semibold" href={link(r.id)}>Appeal it</Link>}
                </div>
              </div>
            ))}
            {cases.appeals.map((a) => (
              <div key={a.id} id={shortRef("AP", a.id)} className="grid gap-1 md:grid-cols-[minmax(0,1fr)_auto] md:gap-4 px-5 py-3.5 scroll-mt-20 target:bg-sunk">
                <div className="min-w-0"><div className="font-semibold">Appeal · {a.about}</div>{a.decision_reason && <p className="text-ink-3">Operator: {a.decision_reason}</p>}</div>
                <div><Pill>{a.state === "decided" ? appealOutcome(a.decision) : stateWord("appeal", a.state)}</Pill></div>
              </div>
            ))}
          </div>
        </section>
      )}
      {/* open when there is something to appeal; otherwise one line, not an empty form */}
      {anchor !== `appeal-${co.id}` && <span id={`appeal-${co.id}`} aria-hidden className="block scroll-mt-20" /> /* a notice links each company's appeal by its id, whatever its place on the page (26 N-27) */}
      {co.elsewhere ? <p id={anchor} className="rounded-[20px] bg-surface px-5 py-4 text-[13.5px] text-ink-2">To appeal anything for {co.name}, switch to it first; this page acts as {actor.companyName ?? "your current company"}.</p> : <details id={anchor} open={against || !!appealing || (!co.suspended && actor.companyState === "restricted") || co.suspended} className="group rounded-[20px] bg-surface px-5 py-4">
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden flex items-center justify-between gap-3">
          <span><span className="font-display font-[800] text-[18px] tracking-[-0.02em]">Appeal a decision{named && !co.suspended && <> · {co.name}</>}</span><span className="block text-[13px] text-ink-2">{co.suspended ? `${co.name} is suspended. Appeal it here; an upheld appeal lifts the suspension, and you see where it has got to above.` : "A restriction, a suspension, a removed post or a dismissed report against your company can be appealed; you see where it has got to above."}</span></span>
          <span aria-hidden className="text-ink-3 text-[20px] group-open:rotate-45 transition-transform">+</span>
        </summary>
        <ActForm gate={co.suspended ? { ok: true } : allowed(actor, "company.record", null)} action={appealAction} submit="Appeal" tone="line" className="mt-4 grid md:grid-cols-2 gap-3" follow={false}>
          {co.suspended && <input type="hidden" name="companyId" value={co.id} />}
          <Field label="What it is about"><Input name="about" required maxLength={200} defaultValue={appealing ? "A decided report against us" : co.suspended ? "Our suspension" : ""} /></Field>
          {appealing ? <div><input type="hidden" name="reportId" value={appealing} /><p className="text-[13.5px] mt-6">About report <Mono>{shortRef("RP", appealing)}</Mono>; an upheld appeal reverses that decision.</p></div> : against ? <Field label="Report it is about, if any" hint="Press Appeal it beside the decision above to fill this in."><Input name="reportId" /></Field> : null /* a suspension or restriction has no report row to press beside (24 T-5) */}
          <div className="md:col-span-2"><Field label="Your case"><Textarea name="body" required rows={3} maxLength={4000} /></Field></div>
        </ActForm>
      </details>}
    </>
  );
}
