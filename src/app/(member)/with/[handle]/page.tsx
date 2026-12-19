import type { Metadata } from "next";
import { Sums } from "@/ui/Approx";
import { Amount } from "@/ui/Approx";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { fmtDate, fmtMonth, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { pair, concentrationWords } from "@/modules/pairs/queries";
import { Select, ButtonLink } from "@/ui/prim";
import { Label, StateMark } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { Faced } from "@/ui/FaceName";
import { openToAction } from "@/app/_actions/pairs";
import { readParams } from "@/core/params";
import { saidBetween } from "@/modules/messages/queries";
import { mutualsWith, edgesFor } from "@/modules/network/queries";
import { SaidToEachOther, InCommon } from "@/modules/pairs/ui/Between";
import { Alone } from "@/modules/pairs/ui/Alone";
import { IdentitySquare } from "@/ui/IdentitySquare";
import "@/modules/pairs/ui/pair.css";

export async function generateMetadata({ params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<{ of?: string }> }): Promise<Metadata> {
  const { handle } = await params; const sp = await readParams(searchParams);
  const actor = await viewer();
  const meId = sp.of ? await (await import("@/modules/companies/queries")).companyByHandle(sp.of.toLowerCase()).then((c) => c?.company.id ?? null) : actor?.companyId ?? null;
  const p = meId ? await pair(meId, handle.toLowerCase(), actor) : null; // a page both sides opened to anyone is named signed out too (25 T-15)
  return { title: p ? `${p.me.name} & ${p.other.name}` : "Two companies" };
}

/** "Who may open this page" as the line button the doors beside it wear, its form floating under it (as the record's Vouch and Report). */
const MENU = "btn-depth inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[14px] font-semibold whitespace-nowrap text-ink outline outline-1 -outline-offset-1 outline-line transition-colors hover:bg-[color:var(--tint-brand)] list-none cursor-pointer [&::-webkit-details-marker]:hidden group-open:bg-[color:var(--tint-brand)]";
const PANEL = "absolute z-30 left-0 top-full mt-2 w-[min(360px,calc(100vw-2.5rem))] rounded-[14px] bg-surface border border-line p-4 grid gap-3 text-[13.5px] leading-[1.45] shadow-[var(--lift-pop)]";

export default async function With({ params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<{ of?: string }> }) {
  const { handle } = await params;
  const sp = await readParams(searchParams);
  const actor = await viewer();
  const back = `/enter?to=${encodeURIComponent(`/with/${handle}${sp.of ? `?of=${sp.of}` : ""}`)}`;
  // signed out, a pair is read only when both sides opened it to anyone (SPEC §Two companies L425; 25 T-15): /with/ is a public route and
  // this page decides; anything less opened sends a stranger to sign in, as before
  if (!actor && !sp.of) redirect(back);
  // the page belongs to neither: a member sees "me and them"; `?of=` reads another pair when it has been opened
  const meId = sp.of ? (await import("@/modules/companies/queries")).companyByHandle(sp.of.toLowerCase()).then((c) => c?.company.id ?? null) : actor!.companyId;
  const myId = await meId;
  if (!myId) { if (!actor) redirect(back); return <NeedsCompany actor={actor} place="The shared page" />; }
  // a pair needs two: your own handle lists every company you do have a page with, rather than a dead end (pantara1 pair)
  if (!sp.of && actor?.companyId && handle.toLowerCase() === actor.companyHandle) return <Alone lines={await edgesFor(actor.companyId, {}, actor)} />;
  const p = await pair(myId, handle.toLowerCase(), actor);
  if (!p) { if (!actor) redirect(back); notFound(); }
  const tz = actor?.settings ?? DEFAULT_FMT;
  // a third party reads the two by name, never as "you" (25 T-16)
  const you = p.party && actor?.companyId === p.me.id;
  const them = you ? "you" : "them";
  const warn = concentrationWords(p.concentration, p.me.name, p.other.name, you); // said of the side it is true for (26 C-19)
  const canAct = actor ? allowed(actor, "company.act", null) : { ok: false as const, why: "" }; // a viewer reads: forms give way to the reason
  // what the two have said and who both have worked with is the two sides' own business: read for the viewer's company only
  const [said, common] = you ? await Promise.all([saidBetween(p.me.id, p.other.id), mutualsWith(p.me.id, p.other.id)]) : [[], { named: [], unlisted: 0 }];
  const who = p.access === "parties" ? (you ? "the two of you" : "the two companies") : p.access === "members" ? "any member" : "anyone";
  // who waits on whom, said on each open job's own card (the owner 2026-12-04: "this entire page is a mess"): the list of open jobs and the
  // list of every job named the same jobs twice; the jobs whose move is the reader's come first
  const waits = new Map(p.waiting.map((w) => [w.code, w]));
  const moveWords = (w: (typeof p.waiting)[number]) => w.waitsOnMe && w.waitsOnThem ? "Waits on both" : w.waitsOnMe ? (you ? "Waiting on you" : `Waits on ${p.me.name}`) : w.waitsOnThem ? `Waits on ${p.other.name}` : w.what === "under way" ? "Under way" : w.what.startsWith("an operator") ? "Waits on an operator" : "Waits on nobody";
  const onMe = (code: string) => !!(you && waits.get(code)?.waitsOnMe);
  const jobs = [...p.jobs].sort((a, z) => Number(onMe(z.code)) - Number(onMe(a.code)));
  const mineToMove = p.waiting.filter((w) => w.waitsOnMe).length;
  const figures: { label: string; figure: React.ReactNode; sub?: React.ReactNode }[] = [
    { label: p.counts.all === 1 ? `Job between ${them}` : `Jobs between ${them}`, figure: p.counts.all, sub: `${p.counts.done} confirmed${p.counts.handedBack ? `, ${p.counts.handedBack} handed back` : ""}` },
    { label: "Confirmed volume", figure: <Sums by={p.counts.totals} none="0" />, sub: p.counts.first ? `${fmtMonth(p.counts.first, tz)} to ${fmtMonth(p.counts.last!, tz)}` : undefined },
    { label: "Largest", figure: p.counts.largest ? <Amount minor={p.counts.largest.price} currency={p.counts.largest.currency} /> : "None", sub: p.counts.largest?.code },
    // concentration as a figure, each side's share of its confirmed volume that is with the other (SPEC · 5, U2: computed and shown)
    { label: "Concentration", figure: `${Math.round(p.concentration.mine * 100)}% · ${Math.round(p.concentration.theirs * 100)}%`, sub: `${p.me.name} · ${p.other.name}` },
  ];
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      {/* the head, as a record's head card: the two marks joined, the two names, who may open it, and the doors in the platform's buttons */}
      <header className="pair-head grid gap-5 rounded-[24px] bg-surface p-5 md:p-7 min-w-0">
        <div className="rise-stagger grid gap-3 min-w-0">
          <span aria-hidden className="flex items-center gap-0 w-fit"><span className="pair-stamp"><IdentitySquare handle={p.me.handle} size={40} /></span><span className="pair-link mx-1"><i /></span><span className="pair-stamp"><IdentitySquare handle={p.other.handle} size={40} /></span></span>
          <Label>Shared page</Label>
          <h1 className="font-display font-[800] text-[30px] md:text-[42px] leading-[1] tracking-[-0.04em] break-words"><Link className="hover:underline underline-offset-4" href={`/record/${p.me.handle}`}><Faced face={p.me.face} size={14}>{p.me.name}</Faced></Link> <span aria-hidden className="text-ink-3">&amp;</span><span className="sr-only">and</span> <Link className="hover:underline underline-offset-4" href={`/record/${p.other.handle}`}><Faced face={p.other.face} size={14}>{p.other.name}</Faced></Link></h1>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="pair-chip"><Icon name="lock" size={14} />Open to {who}</span>
            {p.vouch && <span className="pair-chip pair-chip-ok"><Icon name="check" size={14} />Vouched</span>}
            {warn && <span className="pair-chip pair-chip-me">{warn}</span>}
          </div>
        </div>
        {you && (
          <div className="relative flex gap-2 flex-wrap items-start">
            <ButtonLink href={`/jobs/new?invite=${p.other.id}`}>Post a job to them</ButtonLink>
            <ButtonLink href={`/inbox?with=${p.other.handle}`} tone="line">Message them</ButtonLink>
            <details data-menu className="group sm:relative">
              <summary className={MENU}>Who may open this page</summary>
              <div className={PANEL}>
                <ActForm gate={canAct} action={openToAction} submit="Set" tone="line" follow={false} className="flex gap-2 items-end flex-wrap [&>div]:mt-0"><input type="hidden" name="otherCompanyId" value={p.other.id} /><Select name="audience" aria-label="Who may open this page" defaultValue={p.mine} className="py-1.5"><option value="parties">readable by the two of us</option><option value="members">readable by members</option><option value="public">readable by anyone</option></Select></ActForm>
              </div>
            </details>
          </div>
        )}
      </header>

      {/* the figures as one hairline strip, as the record draws its own */}
      <section aria-label="The two in figures" className="grid gap-3 min-w-0">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] min-w-0">
          {figures.map((f) => (
            <div key={f.label} className="bg-surface grid content-start gap-1 px-4 md:px-5 py-4 min-w-0">
              <b className="font-display font-[800] text-[22px] sm:text-[26px] leading-none tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere]">{f.figure}</b>
              <span className="text-[13px] font-semibold text-ink">{f.label}</span>
              {f.sub && <span className="text-[12.5px] leading-[1.35] text-ink-2">{f.sub}</span>}
            </div>
          ))}
        </div>
      </section>

      <div className="pair-cols min-w-0">
        <section aria-labelledby="pair-jobs" className="grid gap-3 content-start min-w-0">
          <div className="flex items-baseline justify-between gap-3 flex-wrap">
            <h2 id="pair-jobs" className="font-display font-[800] text-[20px] tracking-[-0.02em]">Every job between {them} <span className="text-ink-3 font-semibold tabular-nums">{p.jobs.length}</span></h2>
            {you && mineToMove > 0 && <span className="pair-chip pair-chip-me">{mineToMove} {mineToMove === 1 ? "waits" : "wait"} on you</span>}
          </div>
          {p.jobs.length === 0 ? (you ? <EmptyState title="No jobs between you yet" what="Post one and offer it to them, or accept one of theirs." next={{ label: "Post a job", href: `/jobs/new?invite=${p.other.id}` }} /> : <EmptyState title="No jobs between them that you may see" what="Only jobs open to you elsewhere are listed here." />) : (
            <ul className="grid gap-3">{jobs.map((j) => {
              const w = waits.get(j.code);
              const mine = onMe(j.code);
              const poster = j.posterIsMe ? p.me : p.other;
              return (
                // one job as a card, as the record's wall draws them: its field, state and date, the title with the price, and under a hairline
                // who posted it, the two ticks and whose move it is
                <li key={j.id} className="pair-job grid gap-3 rounded-[18px] bg-surface p-4" data-mine={mine || undefined}>
                  <div className="flex items-center justify-between gap-3 min-w-0 max-sm:flex-col max-sm:items-start max-sm:gap-1.5">
                    <span className="flex items-center gap-1.5 flex-wrap min-w-0">
                      <span className="inline-block max-w-full truncate rounded-full px-2.5 h-6 leading-6 text-[11.5px] font-semibold" style={{ background: j.hue_room, color: j.hue_deep }}>{j.field_name}</span>
                      <StateMark state={j.state} size="sm" />
                      <span className="font-mono text-[11.5px] text-ink-3 whitespace-nowrap">{j.code}</span>
                    </span>
                    {(j.confirmed_at ?? j.accepted_at) && <span className="shrink-0 text-[12px] text-ink-3 whitespace-nowrap">{j.confirmed_at ? `Confirmed ${fmtDate(j.confirmed_at, tz)}` : `Accepted ${fmtDate(j.accepted_at!, tz)}`}</span>}
                  </div>
                  {/* on a phone the price sits under the title: beside "1,500 USDC ≈ £1,174" the title had room for a word a line */}
                  <div className="flex items-start justify-between gap-4 min-w-0 max-sm:flex-col max-sm:gap-1">
                    <Link className="font-display font-[800] text-[17px] leading-[1.2] tracking-[-0.02em] text-ink hover:underline underline-offset-2 min-w-0 [overflow-wrap:anywhere]" href={`/jobs/${j.code}`}>{j.title}</Link>
                    <span className="shrink-0 font-display font-[800] text-[19px] tracking-[-0.02em] whitespace-nowrap"><Amount minor={j.price} currency={j.currency} /></span>
                  </div>
                  <div className="flex items-center gap-2.5 pt-3 border-t border-line min-w-0 flex-wrap">
                    <IdentitySquare handle={poster.handle} size={28} />
                    <span className="grid min-w-0">
                      <span className="text-[11.5px] text-ink-3">Posted by</span>
                      <span className="font-semibold text-[13.5px] text-ink truncate">{poster.name}</span>
                    </span>
                    <Ticks job={j} me={p.me} other={p.other} />
                    <span className="ml-auto flex items-center gap-1.5 flex-wrap justify-end">
                      {w ? <>
                        <span className={`pair-chip ${mine ? "pair-chip-me" : ""}`}>{moveWords(w)}{w.what && w.what !== "under way" && !w.what.startsWith("an operator") && ` · ${w.what}`}</span>
                      </> : (j.state === "confirmed" || j.state === "paid") ? <span className="pair-chip pair-chip-ok"><Icon name="check" size={12} />Confirmed by both</span> : null}
                    </span>
                  </div>
                </li>
              );
            })}</ul>
          )}
        </section>
        <aside className="pair-side grid gap-3.5 content-start min-w-0">
          <SaidToEachOther rows={said} other={p.other.name} when={(d) => fmtDate(d, tz)} />
          <InCommon named={common.named} unlisted={common.unlisted} other={p.other.name} />
        </aside>
      </div>
    </div>
  );
}

/** The two ticks, separately (pantara1 pair): a filled square for each side that confirmed the job. */
function Ticks({ job, me, other }: { job: { confirmed_by: string[] | null; state: string }; me: { id: string; name: string }; other: { id: string; name: string } }) {
  if (!["delivered", "confirmed", "paid", "disputed"].includes(job.state)) return null;
  const by = job.confirmed_by ?? [];
  return (
    <span className="inline-flex gap-1 items-center" aria-label={[me, other].map((c) => `${c.name} ${by.includes(c.id) ? "ticked" : "has not ticked"}`).join(", ")}>
      {[me, other].map((c) => <span key={c.id} title={`${c.name} ${by.includes(c.id) ? "ticked it" : "has not ticked"}`} className="size-[9px] rounded-[2px]" style={by.includes(c.id) ? { background: "var(--color-verified)" } : { outline: "1.5px solid var(--color-line)", outlineOffset: -1 }} />)}
    </span>
  );
}
