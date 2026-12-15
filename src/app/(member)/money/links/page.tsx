// Payment links (Checklist 25): a company takes card payments from its own customers on its own Stripe account.
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { H } from "@/ui/proto";
import { SetUp } from "@/ui/UpLink";
import { sellerAccounts } from "@/core/ports/selling";
import { sellingReady } from "@/modules/money/acts/links";
import { paymentLinksOf } from "@/modules/money/links-queries";
import { PaymentLinks } from "@/modules/money/ui/PaymentLinks";

export const metadata = { title: "Payment links" };

export default async function PaymentLinksPage() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/money/links");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Payment links" />;
  const off = !sellerAccounts();
  const [selling, links] = await Promise.all([off ? { state: "none" as const, country: null } : sellingReady(actor.companyId), paymentLinksOf(actor.companyId)]);
  return (
    <div className="grid gap-6 py-6 max-w-[760px]">
      <SetUp label="Money" href="/money" />
      <H level={1} sub="Take money from your own customers: a link to a Stripe payment page, to send or put on your website. The money goes to your own Stripe account; Pantara takes nothing and never holds it.">Payment links</H>
      <PaymentLinks state={selling.state} country={selling.country} links={links} gate={allowed(actor, "company.money", null)} currency={actor.settings.currency} off={off} />
    </div>
  );
}
