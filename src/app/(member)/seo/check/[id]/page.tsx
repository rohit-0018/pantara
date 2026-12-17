// One business check (Checklist 25), read again while a part is still running.
import { notFound, redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDate } from "@/core/when";
import { H } from "@/ui/proto";
import { SetUp } from "@/ui/UpLink";
import { businessCheckOf } from "@/modules/seo/check-queries";
import { BusinessCheck } from "@/modules/seo/ui/BusinessCheck";
import { sharesOf, shareKey } from "@/modules/outcomes/share-queries";
import { ShareResult } from "@/modules/outcomes/ui/ShareResult";

export const metadata = { title: "Business check" };

export default async function OneCheck({ params }: { params: Promise<{ id: string }> }) {
  const actor = await viewer();
  const { id } = await params;
  if (!actor) redirect(`/enter?to=/seo/check/${id}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The business check" />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await businessCheckOf(id, actor.companyId);
  if (!c) notFound();
  const shares = await sharesOf(actor.companyId);
  return (
    <div className="grid gap-5 py-6 max-w-[760px]">
      <SetUp label="Business check" href="/seo/check" />
      <H level={1} sub={`${c.host} · ${fmtDate(c.at, actor.settings)}${c.free ? " · your free check" : ""}${c.running ? " · still checking" : ""}`}>Business check</H>
      <BusinessCheck c={c} canAct={allowed(actor, "company.act", null).ok} />
      {/* shareable results (Checklist Part 5 item 74): the check, and the live website's latest check, each private until the owner shares it */}
      <section aria-label="Share" className="grid gap-2 rounded-[14px] border border-line bg-surface p-4">
        <h2 className="text-[14px] font-semibold">Share the result</h2>
        <ShareResult kind="business_check" subject={c.id} shareId={shares.get(shareKey("business_check", c.id)) ?? null} gate={allowed(actor, "company.share", null)} what="This business check" />
        {c.website.state === "done" && <ShareResult kind="website" subject={c.site} shareId={shares.get(shareKey("website", c.site)) ?? null} gate={allowed(actor, "company.share", null)} what="The website's latest check" />}
      </section>
    </div>
  );
}
