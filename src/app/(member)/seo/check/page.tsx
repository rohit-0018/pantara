// The business check (Checklist 25): start one, and the company's earlier checks. The first one is free on every plan.
import Link from "next/link";
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDate } from "@/core/when";
import { H } from "@/ui/proto";
import { SetUp } from "@/ui/UpLink";
import { premiumOf } from "@/modules/premium/queries";
import { businessChecksOf, companySite } from "@/modules/seo/check-queries";
import { CheckStart } from "@/modules/seo/ui/CheckStart";

export const metadata = { title: "Business check" };

export default async function BusinessCheckHome() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo/check");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The business check" />;
  const [checks, me, site] = await Promise.all([businessChecksOf(actor.companyId), premiumOf(actor.companyId), companySite(actor.companyId)]);
  return (
    <div className="grid gap-6 py-6 max-w-[760px]">
      <SetUp label="Business analytics" href="/seo" />
      <H level={1} sub="How the business looks to a customer today: its website, its Google listing and reviews, and whether AI assistants name it. Each problem has a Fix it.">Business check</H>
      <CheckStart site={site} free={!checks.length} included={!!me.plan.features.seo_scan} plan={me.plan.name} gate={allowed(actor, "company.edit", null)} />
      {checks.length > 0 && (
        <section aria-label="Earlier checks" className="grid gap-2">
          <h2 className="font-sans font-[650] text-[17px]">Earlier checks</h2>
          <ul className="grid gap-1.5">{checks.map((c) => <li key={c.id}><Link href={`/seo/check/${c.id}`} className="text-[13.5px] underline underline-offset-2">{c.site.replace(/^https?:\/\//, "")}</Link><span className="text-[12.5px] text-ink-3"> · {fmtDate(c.created_at, actor.settings)}{c.free ? " · free" : ""}</span></li>)}</ul>
        </section>
      )}
    </div>
  );
}
