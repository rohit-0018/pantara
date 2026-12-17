import { industryProposals } from "@/modules/companies/queries";
import { industryTree } from "@/core/industry-reads";
import { Room, Display, Lead, Card, Pill, Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { decideIndustryAction } from "@/app/_actions/ops-industries";
import { operatorOnly } from "@/app/(operator)/ops/guard";
import { PROPOSE_AFTER } from "@/core/industries";

export const metadata = { title: "Industries" };

// When enough companies write the same words under "Something else", they become a proposed sub-bracket; an operator accepts it onto the
// list or declines it (client checklist, item 74). Until then each company stays filed under the nearest sub-bracket.
export default async function Industries() {
  await operatorOnly();
  const [rows, tree] = await Promise.all([industryProposals(), industryTree()]);
  const waiting = rows.filter((r) => r.state === "waiting");
  const decided = rows.filter((r) => r.state !== "waiting");
  return (
    <Room>
      <Display>Industries</Display>
      <Lead className="mt-2">Words companies wrote when no sub-bracket fitted. Once {PROPOSE_AFTER} companies write the same thing it waits here. Accept it and it joins the list, and those companies move to it; decline it and they stay under the nearest sub-bracket.</Lead>
      {waiting.length === 0 ? <div className="mt-5"><EmptyState title="Nothing waits" what={`A proposal appears when ${PROPOSE_AFTER} companies write the same words under "Something else".`} /></div> : (
        <div className="grid gap-3 mt-5">
          {waiting.map((r) => (
            <Card key={r.id} tone="sunk" className="grid gap-3 text-[13px]">
              <div className="flex gap-x-3 gap-y-1 flex-wrap items-center">
                <span className="font-semibold text-[14px]">&ldquo;{r.words}&rdquo;</span>
                <Pill>{r.companies} {r.companies === 1 ? "company" : "companies"}</Pill>
                {r.nearest && <span className="text-ink-3">filed for now under {r.bracket}: {r.nearest}</span>}
              </div>
              <ActForm action={decideIndustryAction} submit="Add to the list" tone="dark" className="grid md:grid-cols-2 gap-3">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="accept" value="yes" />
                <Field label="Name on the list"><Input name="name" defaultValue={r.words.charAt(0).toUpperCase() + r.words.slice(1)} minLength={2} maxLength={80} required /></Field>
                <Field label="In the bracket"><Select name="bracketId" defaultValue={r.bracket_id ?? ""} required><option value="">Choose a bracket</option>{tree.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></Field>
              </ActForm>
              <ActForm action={decideIndustryAction} submit="Decline" tone="line">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="accept" value="no" />
              </ActForm>
            </Card>
          ))}
        </div>
      )}
      {decided.length > 0 && (
        <div className="mt-8 grid gap-2 text-[13px]">
          <h2 className="font-semibold text-[15px]">Decided</h2>
          {decided.map((r) => <p key={r.id}>&ldquo;{r.words}&rdquo; · {r.companies} {r.companies === 1 ? "company" : "companies"} · <Pill>{r.state === "accepted" ? "accepted" : "declined"}</Pill></p>)}
        </div>
      )}
    </Room>
  );
}
