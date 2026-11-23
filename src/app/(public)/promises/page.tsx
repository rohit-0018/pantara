// What Pantara promises, as pantara1's /promises: the two documents beside a contents rail (each section a link into it, and when the
// version was published), the version itself, and the two ways out: a person, or what Pantara is. The text is the published version, as is.
import { OG_IMAGES } from "@/core/og";
import { fmtDate } from "@/core/when";
import { viewer } from "@/core/session";
import { termsCurrent, termsStatus } from "@/modules/accounts/queries";
import { Room, Lead, Meta, ButtonLink } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { ActForm } from "@/ui/ActForm";
import { acceptTermsAction } from "@/app/_actions/settings";
import { cardOn } from "@/core/rail-words";
import "./promises.css";
import { TermsMd, CustodyToday, termsSections } from "@/modules/accounts/ui/TermsMd";

export const metadata = { title: "Terms", description: "What Pantara promises its members, and the terms every account accepts.", openGraph: { images: OG_IMAGES, title: "Terms · Pantara", description: "What Pantara promises its members, and the terms every account accepts.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

export default async function Promises() {
  const actor = await viewer();
  const terms = await termsCurrent("terms");
  const policy = await termsCurrent("data_policy");
  const status = actor ? await termsStatus(actor.personId) : null;
  if (!terms) return <EmptyState title="No terms yet" what="No terms are published yet. An operator has to publish them." />;
  const docs = [{ id: "terms", name: "The terms", v: terms }, ...(policy ? [{ id: "policy", name: "What is kept about you", v: policy }] : [])];
  return (
    <div className="grid gap-8 pt-2 max-w-[1180px] w-full mx-auto">
      <header className="promises-head grid gap-2">
        <h1 className="font-display font-[800] text-[40px] md:text-[56px] tracking-[-0.04em] leading-[0.95]">What Pantara promises</h1>
        <Lead className="lead">The terms every account accepts, and what is kept about you. Each is the version as it was published.</Lead>
      </header>
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] items-start">
        {/* the prototype's rail: the documents, then each one's sections; on a phone it sits above the text, and is short. It sticks
            below the sticky top bar (88px, as Settings' side columns do), not under it */}
        <nav aria-label="Contents" className="promises-nav grid gap-5 lg:sticky lg:top-[88px] text-[13.5px]">
          {docs.map((d) => (
            <div key={d.id} className="grid gap-1.5">
              <a href={`#${d.id}`} className="font-semibold text-ink">{d.name}</a>
              <span className="text-[12px] text-ink-3">Version {d.v.version} · published {fmtDate(d.v.published_at, actor?.settings)}</span>
              <ul className="grid gap-1 pl-3 border-l border-line max-lg:hidden">
                {termsSections(d.v.body_md, d.id).map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-ink-2 hover:text-ink">{s.name}</a></li>)}
              </ul>
            </div>
          ))}
        </nav>
        <div className="grid gap-6 min-w-0">
          <Room id="terms" className="promises-doc scroll-mt-4">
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
            <div className="mt-4"><TermsMd anchor="terms" body={terms.body_md} today={terms.version.includes("draft") ? <CustodyToday card={cardOn()} /> : null} /></div>
          </Room>
          {policy && (
            <Room id="policy" tone="sunk" className="promises-doc scroll-mt-4">
              <Meta>Data policy · version {policy.version}</Meta>
              <div className="mt-4"><TermsMd anchor="policy" body={policy.body_md} /></div>
            </Room>
          )}
          <div className="flex gap-2.5 flex-wrap">
            <ButtonLink href="/help" tone="dark">Something is wrong and I need a person</ButtonLink>
            <ButtonLink href="/welcome" tone="line" className="bg-surface">What Pantara is</ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}
