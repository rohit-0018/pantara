import { EmptyState } from "@/ui/EmptyState";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { seoBoard } from "@/modules/seo/seo-queries";
import { premiumOf } from "@/modules/premium/queries";
import { Door } from "@/modules/seo/ui/Door";
import { ScanRoom } from "@/modules/seo/ui/ScanRoom";
import { Crumbs } from "@/modules/projects/ui/Crumbs";

export const metadata = { title: "SEO & GEO" };

export default async function Seo({ searchParams }: { searchParams: Promise<{ site?: string }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo/site");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Business analytics" />;
  const { site } = await searchParams;
  const [b, me] = await Promise.all([seoBoard(actor.companyId), premiumOf(actor.companyId)]);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-8 pt-2">
      <Crumbs trail={[{ label: "Business analytics", href: "/seo" }, { label: "SEO & GEO" }]} />
      <Door b={b} included={!!me.plan.features.seo_scan} gate={gate()} site={site && /^https?:\/\//.test(site) ? site.slice(0, 300) : undefined} />
      {b.scans.length === 0 ? <EmptyState title="No scans yet" what="Put your site's address in the box above and the scan reads what engines and assistants can see, judged against the checklist. Fixes come back as jobs you can post." /> : b.scans.map((s) => (
        <ScanRoom key={s.id} s={s} hues={b.hues} actor={actor} gate={gate()} />
      ))}
    </div>
  );
}
