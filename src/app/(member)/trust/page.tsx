import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { readParams } from "@/core/params";
import { PRoom, Label, Fig } from "@/ui/proto";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { disputesOf } from "@/modules/jobs/dispute-queries";
import { reportsFiledBy } from "@/modules/moderation/queries";
import { Disputes, Reports } from "@/modules/moderation/ui/TrustLists";
import { ReportSomebody, Rules } from "@/modules/moderation/ui/TrustSide";

export const metadata = { title: "Trust & Safety" };

/** The member's own Trust & Safety (pantara1 /trust): their disputes, the reports they filed, the rules the writes enforce, and a way to report. */
export default async function Trust({ searchParams }: { searchParams: Promise<{ report?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/trust");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Trust & Safety" />;
  const [disputes, reports] = await Promise.all([disputesOf(actor.companyId), reportsFiledBy(actor.companyId)]);
  const open = disputes.filter((d) => !d.decidedAt).length;
  const waiting = reports.filter((r) => !r.decision).length;
  return (
    <div className="grid gap-6 pt-2">
      <PRoom tone="dark" lit>
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="grid gap-3">
            <Label tone="var(--color-oink-2)">Trust & Safety</Label>
            <h1 className="display" style={{ fontSize: "clamp(32px, 5vw, 56px)" }}>Two things a machine never decides here</h1>
            <p className="text-[15px] text-oink-2 max-w-[60ch]">Who was right about held money, and whether a company is restricted. A person decides both and writes the reason to both sides.</p>
            <Link href="#report" className="w-fit inline-flex items-center h-11 px-5 rounded-full bg-brand text-[#1b1420] font-semibold text-[14px]">Report somebody</Link>
          </div>
          <div className="flex gap-8 flex-wrap rounded-[28px] px-6 py-5 bg-brand-deep2" style={{ boxShadow: "inset 0 0 0 1px var(--color-oline)" }}>
            <Fig value={open} tone={open ? "var(--color-brand)" : undefined} label={open === 1 ? "dispute waiting on a person" : "disputes waiting on a person"} size={56} />
            <Fig value={waiting} tone={waiting ? "var(--color-brand)" : undefined} label={waiting === 1 ? "report not decided yet" : "reports not decided yet"} size={56} />
          </div>
        </div>
      </PRoom>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,400px)] items-start">
        <div className="grid gap-6 min-w-0">
          <Disputes rows={disputes} f={actor.settings} />
          <Reports rows={reports} f={actor.settings} companyId={actor.companyId} />
          <Rules />
        </div>
        <div className="grid gap-6">
          <ReportSomebody gate={allowed(actor, "company.act", null)} handle={sp.report} />
        </div>
      </div>
    </div>
  );
}
