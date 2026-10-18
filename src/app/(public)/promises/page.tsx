import { fmtDate } from "@/core/when";
import { viewer } from "@/core/session";
import { termsCurrent, termsStatus } from "@/modules/accounts/queries";
import { Room, Display, Lead, Meta } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { ActForm } from "@/ui/ActForm";
import { acceptTermsAction } from "@/app/_actions/settings";
import { cardOn } from "@/core/rail-words";
import { TermsMd, CustodyToday } from "@/modules/accounts/ui/TermsMd";

export const metadata = { title: "Terms", description: "What Pantara promises its members, and the terms every account accepts.", openGraph: { title: "Terms · Pantara", description: "What Pantara promises its members, and the terms every account accepts.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

export default async function Promises() {
  const actor = await viewer();
  const terms = await termsCurrent("terms");
  const policy = await termsCurrent("data_policy");
  const status = actor ? await termsStatus(actor.personId) : null;
  if (!terms) return <EmptyState title="No terms yet" what="No terms are published yet. An operator has to publish them." />;
  return (
    <div className="grid gap-6 pt-2 max-w-[760px] mx-auto">
      <Room>
        <Meta>Terms · version {terms.version}</Meta>
        {/* a draft on purpose until counsel signs off (DEVIATIONS 2026-10-14); said plainly, not as "awaiting counsel" (26 V-36) */}
        {terms.version.includes("draft") && <p className="mt-3 rounded-[14px] bg-delivered-room text-delivered-deep px-4 py-3 text-[13.5px] font-semibold">This is a draft while a lawyer reviews it. When the final terms are published, you are asked to accept them before you act again.</p>}
        {status?.accepted && <Lead className="mt-2">You accepted version {status.accepted.version} on {fmtDate(status.accepted.at, actor?.settings)}.</Lead>}
        {status && !status.accepted && status.current && !status.mustReaccept && <Lead className="mt-2">You have not accepted version {status.current.version} yet.</Lead>}
        {status && status.current && (status.mustReaccept || !status.accepted) && (
          <ActForm action={acceptTermsAction} submit={`Accept version ${status.current.version}`} className="mt-3" follow={false}>
            <p className="text-[14px]">{status.mustReaccept ? `Version ${status.current.version} is a material change. Read it below; accepting lets you act again.` : `Read version ${status.current.version} below and accept it; it is recorded against your account.`}</p>
            <input type="hidden" name="termsVersionId" value={status.current.id} />
          </ActForm>
        )}
        {/* the draft's Money section describes the regulated holder that replaces the manual rail; until then the job pages' words are the
            true ones. The draft is not rewritten before counsel reads it (26 C-13; DEVIATIONS 2026-10-17), so the note stands under the
            Money heading, before the draft's first sentence, and says which arrangement each describes (27 R-8) */}
        <div className="mt-4"><TermsMd body={terms.body_md} today={terms.version.includes("draft") ? <CustodyToday card={cardOn()} /> : null} /></div>
      </Room>
      {policy && (
        <Room tone="sunk">
          <Meta>Data policy · version {policy.version}</Meta>
          <div className="mt-4"><TermsMd body={policy.body_md} /></div>
        </Room>
      )}
      <Display size="head" className="sr-only">Promises</Display>
    </div>
  );
}
