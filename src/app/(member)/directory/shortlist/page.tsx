import { fmtDate } from "@/core/when";
import { NeedsCompany } from "@/ui/NeedsCompany";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { fmt } from "@/core/money";
import { shortlistOf } from "@/modules/directory/queries";
import { postedBy } from "@/modules/jobs/queries";
import { Room, Display, Lead, Pill, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { unshortlistAction, inviteFromShortlistAction } from "@/app/_actions/directory";

export const metadata = { title: "Shortlist" };

export default async function Shortlist() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/directory/shortlist");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Your shortlist" />;
  const [rows, jobs] = await Promise.all([shortlistOf(actor.companyId, actor), postedBy(actor.companyId)]);
  const open = jobs.filter((j) => j.state === "open");
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-5 pt-2">
      <Room><Display>Shortlist</Display><Lead className="mt-2">Side by side, from the record. Invite any of them straight to a job you posted.</Lead></Room>
      {rows.length === 0 ? <EmptyState title="Nobody shortlisted yet" what="Press Shortlist on a company in the directory." next={{ label: "Find companies", href: "/directory" }} /> : (
        <Room>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] min-w-[720px]">
              <thead><tr className="text-left text-ink-3"><th className="py-1 pr-3">Company</th><th className="pr-3">Score</th><th className="pr-3">Delivered</th><th className="pr-3">Volume</th><th className="pr-3">Last</th><th className="pr-3">Fields</th><th className="pr-3">Where</th><th className="pr-3">Note</th><th></th></tr></thead>
              <tbody>{rows.map((c) => (
                <tr key={c.id} className="border-t border-line align-top">
                  <td className="py-2 pr-3"><Link className="font-semibold underline" href={`/record/${c.handle}`}>{c.name}</Link>{c.available && <Pill className="ml-1">available</Pill>}<div className="text-ink-3">{c.trade}</div></td>
                  <td className="pr-3">{c.score === null ? <span className="text-ink-3">kept private</span> : <b>{c.score}</b>}<div className="text-ink-3 text-[11.5px]">identity {c.components?.identity?.points ?? 0} · profile {c.components?.profile?.points ?? 0} · delivered {c.components?.delivery?.points ?? 0} · paying {c.components?.paying?.points ?? 0}</div></td>
                  <td className="pr-3">{c.deliveries}</td>
                  <td className="pr-3">{fmt(c.volume, "GBP")}</td>
                  <td className="pr-3">{c.last_delivered ? fmtDate(c.last_delivered, tz) : "—"}</td>
                  <td className="pr-3">{c.fields.join(", ") || "—"}</td>
                  <td className="pr-3">{c.location ?? "—"}{c.size && ` · ${c.size}`}</td>
                  <td className="pr-3 text-ink-2">{c.note ?? ""}</td>
                  <td className="grid gap-1">
                    {open.length > 0 && <ActForm gate={gate()} action={inviteFromShortlistAction} submit="Invite" tone="line" className="flex gap-1 items-end" follow={false}><input type="hidden" name="companyId" value={c.id} /><Select name="jobId" className="py-1 text-[12px]">{open.map((j) => <option key={j.id} value={j.id}>{j.code}</option>)}</Select></ActForm>}
                    <ActForm gate={gate()} action={unshortlistAction} submit="Remove" tone="line" follow={false}><input type="hidden" name="companyId" value={c.id} /></ActForm>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Room>
      )}
    </div>
  );
}
