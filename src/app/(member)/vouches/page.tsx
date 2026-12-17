import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDate } from "@/core/when";
import { PRoom, H, Label } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { MARK_WORDS, LINK_WORDS, type Link as LinkKind } from "@/core/claims";
import { claimsOf, asksFor, asksBy, givenBy, suggestionsFor, receiptsOf, barredUntil } from "@/modules/vouches/queries";
import { ClaimList, OwnClaimDoors, AddClaim, AnswerAsk, ClaimMark } from "@/modules/vouches/ui/Claims";
import { withdrawVouchAction, takeCorrectionAction, withdrawAskAction } from "@/app/_actions/vouches";

export const metadata = { title: "Your lines and vouches" };

/** The member's own claims and vouches (Checklist 84-88; design/56): every line on their card and their company page with its mark, who
 *  could confirm each ("3 people on Pantara worked at Acme when you did"), the asks waiting on them filled in, what they asked of others
 *  (a declined ask reads as waiting), and the vouches they gave. */
export default async function Vouches() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/vouches");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Your lines and vouches" />;
  const [{ mine, company }, waiting, asked, given, receipts, barred] = await Promise.all([
    claimsOf(actor.personId, actor.companyId), asksFor(actor.personId), asksBy(actor.personId), givenBy(actor.personId), receiptsOf(actor.companyId), barredUntil(actor.personId),
  ]);
  const own = [...mine, ...company];
  const suggestions = new Map(await Promise.all(own.map(async (c) => [c.id, await suggestionsFor(c.id)] as const)));
  const companyGate = allowed(actor, "company.record", null);
  const tz = actor.settings;
  const said = own.filter((c) => c.mark === "said").length;
  const lineDoors = (c: (typeof own)[number]) => <OwnClaimDoors c={c} suggestions={suggestions.get(c.id) ?? []} receipts={receipts} gate={c.personId ? undefined : companyGate} />;
  // Pantara AI's suggestion under a line said by you: who on Pantara could confirm it (item 85)
  const hint = (id: string) => { const s = suggestions.get(id) ?? []; return s.length ? `${s.length} ${s.length === 1 ? "person" : "people"} on Pantara could confirm this: ${s.slice(0, 3).map((x) => x.name).join(", ")}${s.length > 3 ? " and more" : ""}. Ask them to confirm?` : null; };
  return (
    <div className="grid gap-6 pt-2 max-w-[980px]">
      <PRoom className="grid gap-2">
        <Label>Your lines and vouches</Label>
        <h1 className="font-display font-[800] text-[32px] md:text-[40px] leading-[1] tracking-[-0.035em]">Every line shows how it&apos;s known</h1>
        <p className="text-[14.5px] text-ink-2 max-w-[70ch]">A line you write or import shows as <b>{MARK_WORDS.said}</b>, in grey, and never counts. It moves up when people who can be shown to know it confirm it, when a job both sides confirmed proves it, or when a register or a work email checks it. Confirmations count toward your Trust Score, up to 15; recommendations show on your card and add no points.</p>
        {barred && <p className="text-[13.5px] font-semibold text-disputed-deep">A line you confirmed was proven false, so you can&apos;t vouch until {fmtDate(barred, tz)}.</p>}
      </PRoom>

      {waiting.length > 0 && (
        <PRoom id="asks" className="grid gap-3 scroll-mt-24">
          <H level={2}>Asked of you · {waiting.length}</H>
          <ul className="grid gap-4">{waiting.map((a) => (
            <li key={a.id} id={`ask-${a.id}`} className="grid gap-2 border-t border-line pt-3 first:border-0 first:pt-0 scroll-mt-28">
              <p className="text-[14px]"><b>{a.asker_name ?? a.asker_company}</b>{a.asker_name && <> of <Link className="underline" href={`/record/${a.asker_handle}`}>{a.asker_company}</Link></>} asks you to confirm: <b>“{a.line}”</b>{a.org_name && <span className="text-ink-2"> · {a.org_name}</span>}{(a.from_year || a.to_year) && <span className="text-ink-2"> · {a.from_year ?? "?"}–{a.to_year ?? "now"}</span>}</p>
              {a.note && <p className="text-[13px] text-ink-2">“{a.note}”</p>}
              <AnswerAsk askId={a.id} line={a.line} />
            </li>
          ))}</ul>
        </PRoom>
      )}

      <PRoom id="lines" className="grid gap-4 scroll-mt-24">
        <H level={2} sub={own.length ? `${own.length - said} of ${own.length} checked some way` : undefined}>Your lines</H>
        <ClaimList claims={mine} actions={lineDoors} empty={<p className="text-[13.5px] text-ink-2">No lines on your card yet. Add your roles, work and study below; each arrives said by you.</p>} />
        {mine.map((c) => c.mark === "said" && hint(c.id) ? <p key={`h${c.id}`} className="text-[12.5px] text-ink-2">“{c.line.slice(0, 50)}”: {hint(c.id)}</p> : null)}
        <details className="rounded-[16px] border border-line p-4"><summary className="cursor-pointer font-semibold text-[14px]">Add a line to your card</summary><div className="pt-3"><AddClaim on="me" /></div></details>
        <Label className="pt-2">On {actor.companyName ?? "your company"}&apos;s page</Label>
        <ClaimList claims={company} actions={lineDoors} empty={<p className="text-[13.5px] text-ink-2">No lines on the company page yet.</p>} />
        {companyGate.ok && <details className="rounded-[16px] border border-line p-4"><summary className="cursor-pointer font-semibold text-[14px]">Add a line to the company page</summary><div className="pt-3"><AddClaim on="company" /></div></details>}
      </PRoom>

      <PRoom id="asked" className="grid gap-3 scroll-mt-24">
        <H level={2}>You asked</H>
        {asked.length === 0 ? <p className="text-[13.5px] text-ink-2">Nobody asked yet. Under a line, Ask someone to confirm it picks a person who could know it.</p> : (
          <ul className="grid gap-2 text-[13.5px]">{asked.map((a) => (
            <li key={a.id} id={`asked-${a.id}`} className="flex gap-2 flex-wrap items-center scroll-mt-28">
              <span><b>{a.to_name ?? a.to_company}</b> · “{a.line.slice(0, 80)}” · </span>
              {a.state === "open" && <><span className="text-ink-2">waiting on them since {fmtDate(a.created_at, tz)}</span><ActForm action={withdrawAskAction} submit="Take it back" tone="quiet" follow={false} className="[&>div]:mt-0"><input type="hidden" name="askId" value={a.id} /></ActForm></>}
              {a.state === "confirmed" && <span className="text-verified-deep font-semibold">confirmed</span>}
              {a.state === "used" && <span className="text-verified-deep font-semibold">confirmed in their wording</span>}
              {a.state === "corrected" && <><span>would confirm it as <b>“{a.correction}”</b> ({a.how_known})</span><ActForm action={takeCorrectionAction} submit="Use their wording" tone="brand" follow={false} className="[&>div]:mt-0"><input type="hidden" name="askId" value={a.id} /></ActForm></>}
            </li>
          ))}</ul>
        )}
      </PRoom>

      <PRoom id="given" className="grid gap-3 scroll-mt-24">
        <H level={2}>You vouched</H>
        {given.length === 0 ? <p className="text-[13.5px] text-ink-2">Nothing yet. On someone&apos;s card, Confirm this puts your name to one line; Recommend praises them in a field.</p> : (
          <ul className="grid gap-2 text-[13.5px]">{given.map((g) => (
            <li key={g.id} className="flex gap-2 flex-wrap items-center">
              <span>{g.kind === "confirmation" ? <>Confirmed <b>“{g.claim_line ?? "a line"}”</b></> : <>Recommended in <b>{g.field_name}</b></>} for <Link className="underline" href={`/record/${g.to_handle}`}>{g.to_name}</Link></span>
              {g.kind === "confirmation" && (g.link ? <ClaimMark mark="people" title={LINK_WORDS[g.link as LinkKind]} /> : <span className="text-[12px] text-ink-3">as a contact: no checkable link yet</span>)}
              {g.state === "superseded" && <span className="text-[12px] text-ink-3">Replaced</span>}
              {g.proven_false_at ? <span className="text-[12px] font-semibold text-disputed-deep">proven false {fmtDate(g.proven_false_at, tz)}</span>
                : g.state === "confirmed" && <ActForm action={withdrawVouchAction} submit="Take it back" tone="quiet" follow={false} className="[&>div]:mt-0" confirm="Take this vouch back? It stops showing and stops counting."><input type="hidden" name="vouchId" value={g.id} /></ActForm>}
            </li>
          ))}</ul>
        )}
      </PRoom>
    </div>
  );
}
