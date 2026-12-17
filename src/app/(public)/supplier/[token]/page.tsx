// The address a supplier's invitation mail points at (Checklist 55): a business they already work for asked them to do one job here.
// Signed out: Join, then back here. Signed in with a company: take it up, and the job is offered to that company privately. The page
// names the business and the job, or says in words why the link no longer works.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { ActForm } from "@/ui/ActForm";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { claimSupplierAction } from "@/app/_actions/jobs";
import { supplierInviteByToken } from "@/modules/jobs/route-queries";

export const metadata = { title: "Supplier invitation" };

const DEAD: Record<string, string> = {
  withdrawn: "This invitation was withdrawn. Ask whoever invited you for a new one.",
  expired: "This invitation link has expired. Ask whoever invited you for a new one.",
  gone: "That job is no longer open. You can still join Pantara and be offered the next one.",
  claimed: "This invitation has been taken up already. If it was you, the job is on your Requests.",
};

export default async function SupplierInvite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/join?to=${encodeURIComponent(`/supplier/${token}`)}`);
  const inv = await supplierInviteByToken(token);
  if (!inv) return <EntryCard title="This invitation does not work" lead="The link may be cut short or mistyped. Open it again from the email, or ask whoever invited you for a new one.">{null}</EntryCard>;
  if (inv.linkState !== "open") return <EntryCard title="This invitation does not work" lead={DEAD[inv.linkState]}>{inv.linkState === "claimed" ? <Link href="/work" className="underline">Open your work</Link> : null}</EntryCard>;
  const lead = `${inv.company_name} invited you to do "${inv.title}" (${inv.field_name}, ${fmt(BigInt(inv.price), inv.currency)}) on Pantara. Take it up and the job is offered to you privately: the money is held before you start, you are paid through Pantara, and the work builds your record so other businesses can find you.`;
  if (!actor.companyId) return <EntryCard title={`Do a job for ${inv.company_name}`} lead={lead}><p className="text-[14px]">First set up your business on Pantara, then open this link again. <Link href="/start" className="underline font-semibold">Set up your business</Link></p></EntryCard>;
  return (
    <EntryCard title={`Do a job for ${inv.company_name}`} lead={lead}>
      {inv.requires_licence_kind && <p className="text-[13.5px] text-ink-2">This field needs a checked {inv.requires_licence_kind.length <= 4 ? inv.requires_licence_kind.toUpperCase() : inv.requires_licence_kind.replace(/-/g, " ")} licence: the job is offered to you once yours has been checked.</p>}
      <ActForm action={claimSupplierAction} submit={`Take it up as ${actor.companyName ?? "my business"}`} tone="brand" className={entryForm}><input type="hidden" name="token" value={token} /></ActForm>
    </EntryCard>
  );
}
