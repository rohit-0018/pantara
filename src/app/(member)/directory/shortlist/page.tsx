import { fmtDate } from "@/core/when";
import { Amount } from "@/ui/Approx";
import { NeedsCompany } from "@/ui/NeedsCompany";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { shortlistOf } from "@/modules/directory/queries";
import { postedBy } from "@/modules/jobs/queries";
import { PRoom, Label } from "@/ui/proto";
import { Pill, Select, ButtonLink, DemoMark } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { Faced } from "@/ui/FaceName";
import "./shortlist-depth.css";
import { unshortlistAction, inviteFromShortlistAction } from "@/app/_actions/directory";

export const metadata = { title: "Shortlist" };

const PARTS = [{ k: "identity", name: "who", of: 20 }, { k: "profile", name: "record", of: 30 }, { k: "delivery", name: "work", of: 50 }, { k: "paying", name: "paying", of: 25 }] as const;

export default async function Shortlist() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/directory/shortlist");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Your shortlist" />;
  const [rows, jobs] = await Promise.all([shortlistOf(actor.companyId, actor.personId, actor), postedBy(actor.companyId)]);
  const open = jobs.filter((j) => j.state === "open");
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      <PRoom tone="hue" hue={{ solid: "var(--color-d-pr)", room: "var(--color-d-pr-room)", deep: "var(--color-d-pr-deep)" }} className="flex items-end justify-between gap-4 flex-wrap">
        <div className="grid gap-2 min-w-0">
          <Label>{rows.length} set aside</Label>
          <h1 className="font-display font-[800] text-[34px] md:text-[48px] leading-[0.95] tracking-[-0.04em]">Shortlist</h1>
          <p className="text-[15px] leading-[1.45] max-w-[58ch]">Side by side, from the record. The list is yours alone; your colleagues keep their own. Invite any of them straight to a job you posted.</p>
        </div>
        <ButtonLink href="/directory" tone="quiet">Find more companies</ButtonLink>
      </PRoom>
      {rows.length === 0 ? <EmptyState title="Nobody shortlisted yet" what="Press Shortlist on a company in the directory." next={{ label: "Find companies", href: "/directory" }} /> : (
        <>
          {open.length === 0 && (
            <div className="rounded-[20px] bg-sunk px-5 py-4 flex items-center justify-between gap-3 flex-wrap">
              <p className="text-[14px]"><b>You have no open job to invite them to.</b> Post one, then come back.</p>
              <ButtonLink href="/jobs/new">Post a job</ButtonLink>
            </div>
          )}
          <ul className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
            {rows.map((c) => (
              <li key={c.id} data-available={c.available ? "" : undefined} className="short-card rounded-[24px] bg-surface p-5 md:p-6 flex flex-col gap-4 min-w-0">
                <div className="grid gap-0.5 min-w-0">
                  <div className="flex items-start justify-between gap-2"><Link className="font-display font-[800] text-[20px] leading-[1.1] tracking-[-0.03em] hover:underline break-words min-w-0" href={`/record/${c.handle}`}><Faced face={c.face}>{c.name}</Faced>{c.demo && <DemoMark />}</Link>{c.available && <Pill hue={{ room: "var(--color-verified-room)", deep: "var(--color-verified-deep)" }}>available</Pill>}</div>
                  <span className="text-[12.5px] text-ink-2">{[c.trade, c.location, c.size && `${c.size === "1" ? "1 person" : `${c.size} people`}`].filter(Boolean).join(" · ")}</span>
                </div>
                <div className="grid grid-cols-3 gap-[2px] rounded-[14px] overflow-hidden text-center">
                  <div className="p-3 grid gap-0.5" style={{ background: "var(--color-d-pr-room)", color: "var(--color-d-pr-deep)" }}><span className="font-display font-[800] text-[24px] leading-none">{c.score === null ? "–" : c.score}</span><span className="text-[11.5px]">{c.score === null ? "score private" : "score"}</span></div>
                  <div className="p-3 grid gap-0.5" style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}><span className="font-display font-[800] text-[24px] leading-none">{c.deliveries}</span><span className="text-[11.5px]">delivered</span></div>
                  <div className="p-3 grid gap-0.5" style={{ background: "var(--color-d-le-room)", color: "var(--color-d-le-deep)" }}><span className="font-display font-[800] text-[16px] leading-[1.5] truncate">{c.volume === null ? "–" : <Amount minor={c.volume} currency="GBP" />}</span><span className="text-[11.5px]">{c.volume === null ? "too few public jobs to sum" : "public volume in GBP"}{c.otherCurrency > 0 && <> · {c.otherCurrency} more in other currencies</>}</span></div>
                </div>
                {c.components?.identity && (
                  <div className="grid grid-cols-4 gap-2" aria-label="The score's four parts">
                    {PARTS.map((p) => { const pts = c.components?.[p.k]?.points ?? 0; return (
                      <div key={p.k} className="grid gap-1"><div className="h-1.5 rounded-full bg-sunk overflow-hidden" aria-hidden><div className="h-full rounded-full" style={{ width: `${Math.round((pts / p.of) * 100)}%`, background: "var(--color-d-pr-deep)" }} /></div><span className="text-[11px] text-ink-2 leading-tight"><b className="text-ink">{pts}</b>/{p.of} {p.name}</span></div>
                    ); })}
                  </div>
                )}
                <div className="text-[12.5px] text-ink-2 grid gap-0.5">
                  {c.fields.length > 0 && <span>{c.fields.join(", ")}</span>}
                  <span>{c.last_delivered ? <>Last confirmed {fmtDate(c.last_delivered, tz)}</> : "Nothing confirmed yet"}</span>
                  {c.note && <span className="text-ink">“{c.note}”</span>}
                </div>
                <div className="mt-auto grid gap-2">
                  {open.length > 0 && (
                    <ActForm gate={gate()} action={inviteFromShortlistAction} submit="Invite" tone="dark" className="grid [&>div]:mt-2" follow={false}>
                      <input type="hidden" name="companyId" value={c.id} />
                      <label className="grid gap-1 text-[12px] text-ink-2">To which open job<Select name="jobId" className="py-2 text-[13px]">{open.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title.slice(0, 48)}</option>)}</Select></label>
                    </ActForm>
                  )}
                  <ActForm gate={gate()} action={unshortlistAction} submit="Remove" tone="line" follow={false} className="[&>div]:mt-0 [&_button]:px-3.5 [&_button]:py-1.5 [&_button]:text-[13px]"><input type="hidden" name="companyId" value={c.id} /></ActForm>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
