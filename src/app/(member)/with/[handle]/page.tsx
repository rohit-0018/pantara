import type { Metadata } from "next";
import { Sums } from "@/ui/Approx";
import { Amount, Approx } from "@/ui/Approx";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { fmtDate, fmtMonth, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { pair, concentrationWords } from "@/modules/pairs/queries";
import { Pill, Select, ButtonLink } from "@/ui/prim";
import { PRoom, Label, Fig, H, StateMark } from "@/ui/proto";
import { NETWORK_HUE } from "@/modules/network/ui/Door";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { Faced } from "@/ui/FaceName";
import { openToAction } from "@/app/_actions/pairs";
import { possessive } from "@/ui/words";
import { readParams } from "@/core/params";
import { saidBetween } from "@/modules/messages/queries";
import { mutualsWith, edgesFor } from "@/modules/network/queries";
import { SaidToEachOther, InCommon } from "@/modules/pairs/ui/Between";
import { Alone } from "@/modules/pairs/ui/Alone";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { Tilt } from "@/ui/fx/Tilt";
import "@/modules/pairs/ui/pair.css";

export async function generateMetadata({ params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<{ of?: string }> }): Promise<Metadata> {
  const { handle } = await params; const sp = await readParams(searchParams);
  const actor = await viewer();
  const meId = sp.of ? await (await import("@/modules/companies/queries")).companyByHandle(sp.of.toLowerCase()).then((c) => c?.company.id ?? null) : actor?.companyId ?? null;
  const p = meId ? await pair(meId, handle.toLowerCase(), actor) : null; // a page both sides opened to anyone is named signed out too (25 T-15)
  return { title: p ? `${p.me.name} & ${p.other.name}` : "Two companies" };
}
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
  const sums = (t: Record<string, bigint>) => Object.entries(t).map(([c, v]) => fmt(v, c)).join(" · ") || "—";
  const warn = concentrationWords(p.concentration, p.me.name, p.other.name, you); // said of the side it is true for (26 C-19)
  const canAct = actor ? allowed(actor, "company.act", null) : { ok: false as const, why: "" }; // a viewer reads: forms give way to the reason
  // what the two have said and who both have worked with is the two sides' own business: read for the viewer's company only
  const [said, common] = you ? await Promise.all([saidBetween(p.me.id, p.other.id), mutualsWith(p.me.id, p.other.id)]) : [[], { named: [], unlisted: 0 }];
  const who = p.access === "parties" ? (you ? "the two of you" : "the two companies") : p.access === "members" ? "any member" : "anyone";
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      <PRoom tone="hue" hue={NETWORK_HUE} className="grid gap-6">
        <div className="rise-stagger grid gap-2.5 min-w-0">
          <Tilt max={8} className="w-fit"><span aria-hidden className="flex items-center gap-0"><span className="pair-stamp"><IdentitySquare handle={p.me.handle} size={44} /></span><span className="pair-link mx-1"><i /></span><span className="pair-stamp"><IdentitySquare handle={p.other.handle} size={44} /></span></span></Tilt>
          <Label>{you ? "Your shared page" : "Their shared page"} · it belongs to neither</Label>
          <h1 className="font-display font-[800] text-[30px] md:text-[46px] leading-[0.98] tracking-[-0.04em] break-words"><Link className="hover:underline" href={`/record/${p.me.handle}`}><Faced face={p.me.face} size={14}>{p.me.name}</Faced></Link> <span aria-hidden>&amp;</span><span className="sr-only">and</span> <Link className="hover:underline" href={`/record/${p.other.handle}`}><Faced face={p.other.face} size={14}>{p.other.name}</Faced></Link></h1>
          <p className="text-[15px] leading-[1.45] max-w-[64ch]">Every job between the two, open and finished, from the record. Who may open this page: {who}{p.party && p.mine !== p.theirs && <> (you chose {p.mine === "parties" ? "the two of you" : p.mine}; {p.other.name} chose {p.theirs === "parties" ? "the two of you" : p.theirs}; the narrower choice wins)</>}.</p>
        </div>
        {/* the card ground, not white at 60%: at night that turned the panel pale grey under white figures (2026-11-23) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-5 rounded-[26px] bg-surface px-6 py-5" style={{ boxShadow: "var(--lift-1)" }}>
          <Fig value={p.counts.all} label={p.counts.all === 1 ? `job between ${them}` : `jobs between ${them}`} sub={`${p.counts.done} confirmed${p.counts.handedBack ? `, ${p.counts.handedBack} handed back` : ""}; the network counts only those on the line`} />
          {p.counts.first && <Fig value={`${fmtMonth(p.counts.first, tz)} → ${fmtMonth(p.counts.last!, tz)}`} size={20} label="first to last" className="[&>span:first-child]:whitespace-normal" />}
          {p.counts.largest && <Fig value={fmt(p.counts.largest.price, p.counts.largest.currency)} money={{ minor: p.counts.largest.price, currency: p.counts.largest.currency }} size={26} label="largest" sub={p.counts.largest.code} />}
          <Fig value={p.counts.handedBack} label="handed back" />
        </div>
        <p className="text-[13.5px] leading-[1.5]">Confirmed volume: <Sums by={p.counts.totals} />. Concentration: {Math.round(p.concentration.mine * 100)}% of {possessive(p.me.name)} confirmed volume is with {p.other.name}; {Math.round(p.concentration.theirs * 100)}% of {you ? "theirs is with you" : `${possessive(p.other.name)} is with ${p.me.name}`}.{warn && <b> {warn}</b>}{p.vouch && <> · Vouch: {p.vouch === "solid" ? "superseded by real work (solid line)" : "confirmed (dotted line)"}</>}</p>
        {you && (
          <div className="flex gap-2 flex-wrap items-start">
            <ButtonLink href={`/jobs/new?invite=${p.other.id}`}>Post a job to them</ButtonLink>
            <ButtonLink href={`/inbox?with=${p.other.handle}`} tone="quiet">Message them</ButtonLink>
            <details className="rounded-[20px] bg-surface text-ink">
              <summary className="cursor-pointer list-none px-5 py-2.5 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">Who may open this page</summary>
              <p className="px-5 pb-2 text-[13px] text-ink-2 max-w-[52ch]">Once opened, the audience you both chose sees the whole page, its concentration figures included.</p>
              <ActForm gate={canAct} action={openToAction} submit="Set" tone="line" follow={false} className="flex gap-2 items-end flex-wrap px-4 pb-4 [&>div]:mt-0"><input type="hidden" name="otherCompanyId" value={p.other.id} /><Select name="audience" aria-label="Who may open this page" defaultValue={p.mine} className="py-1.5"><option value="parties">readable by the two of us</option><option value="members">readable by members</option><option value="public">readable by anyone</option></Select></ActForm>
            </details>
          </div>
        )}
      </PRoom>
      {p.waiting.length > 0 && (
        <section className="grid gap-3">
          <H sub={you || p.party ? "Open jobs between you, and whose move it is." : "Open jobs between them. Whether a held job is funded is the two sides' business, so it reads as under way."}>Who waits on whom</H>
          <ul className="grid gap-2">{p.waiting.map((w) => {
            const mine = w.waitsOnMe && you;
            return (
              <li key={w.code} className="rounded-[20px] px-5 py-3.5 flex items-center gap-3 flex-wrap justify-between" style={mine ? { background: "var(--color-brand-soft)" } : { background: "var(--color-surface)" }}>
                <div className="grid gap-1 min-w-0">
                  <Link className="font-semibold text-[14.5px] hover:underline" href={`/jobs/${w.code}`}>{w.title}</Link>
                  <span className="flex items-center gap-2 flex-wrap text-[12.5px] text-ink-2"><span className="font-mono whitespace-nowrap">{w.code}</span><StateMark state={w.state} size="sm" />{w.what && <span>{w.what}</span>}</span>
                </div>
                <span className="text-[13px] font-semibold">{w.waitsOnMe && w.waitsOnThem ? "Waits on both" : w.waitsOnMe ? (mine ? "Waiting on you" : `Waits on ${p.me.name}`) : w.waitsOnThem ? `Waits on ${p.other.name}` : w.what === "under way" ? "Under way" : w.what.startsWith("an operator") ? "Waits on an operator" : "Waits on nobody"}</span>
              </li>
            );
          })}</ul>
        </section>
      )}
      {p.jobs.length === 0 ? (you ? <EmptyState title="No jobs between you yet" what="Post one and offer it to them, or accept one of theirs." next={{ label: "Post a job", href: `/jobs/new?invite=${p.other.id}` }} /> : <EmptyState title="No jobs between them that you may see" what="Only jobs open to you elsewhere are listed here." />) : (
        <section className="grid gap-3">
          <H>{`Every job between ${them}`}</H>
          <ul className="grid gap-2">{p.jobs.map((j) => (
            <li key={j.id} className="rounded-[20px] bg-surface pl-5 pr-5 py-3.5 flex items-center justify-between gap-3 flex-wrap" style={{ boxShadow: `inset 4px 0 0 ${j.hue_deep}` }}>
              <div className="grid gap-1 min-w-0">
                <Link className="font-semibold text-[14.5px] hover:underline" href={`/jobs/${j.code}`}>{j.title}</Link>
                <span className="flex items-center gap-x-2 gap-y-1 flex-wrap text-[12.5px] text-ink-2"><span className="font-mono whitespace-nowrap">{j.code}</span><Pill hue={{ room: j.hue_room, deep: j.hue_deep }}>{j.field_name}</Pill><StateMark state={j.state} size="sm" /><Ticks job={j} me={p.me} other={p.other} /><span>{j.posterIsMe ? `${p.me.name} posted` : `${p.other.name} posted`}{j.accepted_at && <> · accepted {fmtDate(j.accepted_at, tz)}</>}{j.confirmed_at && <> · confirmed {fmtDate(j.confirmed_at, tz)}</>}</span></span>
              </div>
              <span className="font-display font-[800] text-[17px] tracking-[-0.02em] whitespace-nowrap"><Amount minor={j.price} currency={j.currency} /></span>
            </li>
          ))}</ul>
        </section>
      )}
      <SaidToEachOther rows={said} other={p.other.name} when={(d) => fmtDate(d, tz)} />
      <InCommon named={common.named} unlisted={common.unlisted} other={p.other.name} />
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
