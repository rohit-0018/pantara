import Link from "next/link";
import { viewer } from "@/core/session";
import { fmtDate } from "@/core/when";
import { CLAIM_KIND_WORDS, type ClaimKind } from "@/core/claims";
import { claimsToCheck } from "@/modules/vouches/queries";
import { Room, Display, Lead, Card, Field, Select, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { checkClaimAction } from "@/app/_actions/vouches";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Register checks" };

/** Lines only a register can mark (a licence, a directorship) and raises said closed (Checklist 84, 85; design/56): look each up and mark it
 *  checked officially with the entry, or say it was not found. A vouch never stands in for these. */
export default async function RegisterChecks() {
  await operatorOnly();
  const when = (await viewer())?.settings;
  const rows = await claimsToCheck();
  return (
    <Room>
      <Display>Register checks</Display>
      <Lead className="mt-2">Look each line up in its register, or ask for the proof of a closed raise. Found: it shows as checked officially, with the entry you write. Not found: it stays said by them, and its owner is told what to send.</Lead>
      {rows.length === 0 ? <div className="mt-5"><EmptyState title="Nothing to check" what="Licences, directorships and raises members add land here." /></div> : (
        <div className="grid gap-2 mt-5">{rows.map((r) => (
          <Card key={r.id} tone="sunk" className="py-3 text-[13.5px] grid gap-2">
            <div><b>{r.line}</b> · {CLAIM_KIND_WORDS[r.kind as ClaimKind] ?? r.kind}{r.org_name && <> · {r.org_name}</>}{(r.from_year || r.to_year) && <> · {r.from_year ?? "?"}–{r.to_year ?? "now"}</>}</div>
            <div className="text-ink-2">{r.person ? `${r.person}, on ` : "On "}<Link className="underline" href={`/record/${r.handle}`}>{r.company}</Link> · added {fmtDate(r.created_at, when)}</div>
            <div className="flex gap-2 flex-wrap items-end">
              <ActForm action={checkClaimAction} submit="Found: mark it checked" tone="dark" follow={false} className="flex gap-2 items-end flex-wrap">
                <input type="hidden" name="claimId" value={r.id} /><input type="hidden" name="found" value="1" />
                <Field label="Checked by"><Select name="by" defaultValue={r.kind === "investment" ? "raise" : "register"}><option value="register">the register</option>{r.kind === "investment" && <option value="raise">proof of a closed raise</option>}</Select></Field>
                <Field label="Which register, and the entry"><Input name="ref" minLength={2} maxLength={200} required placeholder="Companies House 01234567" /></Field>
              </ActForm>
              <ActForm action={checkClaimAction} submit="Not found" tone="line" follow={false} className="flex gap-2 items-end flex-wrap">
                <input type="hidden" name="claimId" value={r.id} /><input type="hidden" name="found" value="0" />
                <Field label="Where you looked"><Input name="ref" minLength={2} maxLength={200} required /></Field>
              </ActForm>
            </div>
          </Card>
        ))}</div>
      )}
    </Room>
  );
}
