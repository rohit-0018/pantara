import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { readParams } from "@/core/params";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { Label } from "@/ui/proto";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { addTarget } from "@/modules/synergy/queries";
import { addSomeoneAction } from "@/app/_actions/synergy";

export const metadata = { title: "Add someone" };

// Where an add-me code lands (Checklist 93.1, "one tap or a QR code"): who it names, and one button. Signing in first comes back here.
export default async function AddFromCode({ searchParams }: { searchParams: Promise<{ h?: string; p?: string }> }) {
  const sp = await readParams(searchParams);
  const back = `/network/add?h=${encodeURIComponent(sp.h ?? "")}${sp.p ? `&p=${encodeURIComponent(sp.p)}` : ""}`;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=${encodeURIComponent(back)}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Adding someone" />;
  const t = sp.h ? await addTarget(sp.h, sp.p ?? null) : null;
  if (!t) return <div className="pt-2"><EmptyState title="That code does not name anyone on Pantara" what="Ask them to show their code again, or add them by their @handle." next={{ label: "Add someone", href: "/network/links#add" }} /></div>;
  if (t.company.id === actor.companyId) return <div className="pt-2"><EmptyState title="That is your own code" what="Show it to the other person; they scan it to add you." next={{ label: "Your links", href: "/network/links" }} /></div>;
  const who = t.person ? `${t.person.name}, ${t.company.name}` : t.company.name;
  return (
    <div className="grid gap-5 pt-2 max-w-[560px]">
      <Label><Link className="underline" href="/network/links">Links</Link> · Add someone</Label>
      <div className="rounded-[20px] bg-surface p-6 grid gap-3">
        <h1 className="font-display font-[800] text-[26px] tracking-[-0.03em] leading-tight">Add {who}?</h1>
        {(t.person?.headline || t.company.headline) && <p className="text-[14px] text-ink-2">{t.person?.headline ?? t.company.headline}</p>}
        {t.company.location && <p className="text-[13px] text-ink-3">{t.company.location}</p>}
        <ActForm gate={allowed(actor, "company.act", null)} action={addSomeoneAction} submit={`Add ${t.person?.name ?? t.company.name}`} tone="brand" className="grid gap-2">
          <input type="hidden" name="companyId" value={t.company.id} />
          {t.person && <input type="hidden" name="personId" value={t.person.id} />}
          <Field label="Where you met (optional, only you see it)"><Input name="metAt" maxLength={200} /></Field>
        </ActForm>
        <Link className="underline text-[13px]" href={`/record/${t.company.handle}`}>See their record first</Link>
      </div>
    </div>
  );
}
