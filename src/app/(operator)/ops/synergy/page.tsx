import { synergyTables } from "@/modules/synergy/queries";
import { industryTree } from "@/core/industry-reads";
import { Room, Display, Lead, Card, Pill, Field, Input, Select } from "@/ui/prim";
import { H } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { setFactorAction, setSupplyAction, setComplementAction, setNeedAction } from "@/app/_actions/synergy";
import { operatorOnly } from "@/app/(operator)/ops/guard";
import { KIND_WORDS, type LinkKind } from "@/modules/synergy/factors";

export const metadata = { title: "Synergy" };

// Synergy kept as data (Checklist 95, "stored as data"): every factor's weight, the supply map (who sells to whom, by industry), what each
// industry needs from each field of work, and the pairs of industries that sell to the same customers. Changes take effect at the next
// night run of the links; the supply map also moves by itself as receipts come in (design/59).
export default async function Synergy() {
  await operatorOnly();
  const [t, tree] = await Promise.all([synergyTables(), industryTree()]);
  const name = new Map<string, string>([...tree.map((b) => [b.id, b.name] as const), ...tree.flatMap((b) => b.subs.map((s) => [s.id, `${b.name}: ${s.name}`] as const))]);
  const nm = (id: string) => name.get(id) ?? id;
  const options = [...name.entries()].map(([id, n]) => <option key={id} value={id}>{n}</option>);
  return (
    <Room>
      <Display>Synergy</Display>
      <Lead className="mt-2">What the links between members are worked out from. Each change is used at the next night run; the supply map also learns from receipts, moving each line a little toward what members really buy.</Lead>

      <section className="mt-6 grid gap-2">
        <H level={2} sub="How many links of each kind stand now, and their average strength out of 100.">Links</H>
        {t.links.length === 0 ? <EmptyState title="No links worked out yet" /> : (
          <p className="flex gap-2 flex-wrap">{t.links.map((l) => <Pill key={l.kind}>{KIND_WORDS[l.kind as LinkKind]?.title ?? l.kind}: {l.n} · {l.avg}</Pill>)}</p>
        )}
      </section>

      <section id="factors" className="mt-8 grid gap-3 scroll-mt-20">
        <H level={2} sub="From 0 (not used) to 100. A link's strength is the sum of its reasons' weights, capped at 100. Nothing about a person's age, gender, background, religion or looks is a factor, and no plan buys weight.">Factors</H>
        <div className="grid gap-2 md:grid-cols-2">
          {t.factors.map((f) => (
            <Card key={f.key} tone="sunk" className="grid gap-1.5 text-[13px]">
              <span className="font-semibold">{f.label}</span>
              {f.about && <span className="text-ink-2 text-[12.5px]">{f.about}</span>}
              <ActForm action={setFactorAction} submit="Save" tone="line" fleeting className="flex gap-2 items-end flex-wrap">
                <input type="hidden" name="key" value={f.key} />
                <Field label="Weight"><Input name="weight" type="number" min={0} max={100} step={1} defaultValue={f.weight} required /></Field>
              </ActForm>
            </Card>
          ))}
        </div>
      </section>

      <section id="supply" className="mt-8 grid gap-3 scroll-mt-20">
        <H level={2} sub="Who sells to whom, by industry, from 0 to 10. Set a line to 0 to take it off the map. Lines learnt from receipts say so.">Supply map · {t.supply.length}</H>
        <ActForm action={setSupplyAction} submit="Save the line" tone="dark" className="grid gap-2 md:grid-cols-4 items-end">
          <Field label="Sells"><Select name="seller" required defaultValue=""><option value="">Choose</option>{options}</Select></Field>
          <Field label="To"><Select name="buyer" required defaultValue=""><option value="">Choose</option>{options}</Select></Field>
          <Field label="Weight, 0 to 10"><Input name="weight" type="number" min={0} max={10} step={0.5} required /></Field>
          <Field label="Why, in a line"><Input name="why" maxLength={160} /></Field>
        </ActForm>
        <div className="grid gap-1 text-[12.5px] max-h-[480px] overflow-auto">
          {t.supply.map((s) => <p key={`${s.seller}>${s.buyer}`}>{nm(s.seller)} → {nm(s.buyer)} · <b>{Number(s.weight)}</b>{s.source !== "hand" ? ` (${s.source === "receipts" ? `learnt from ${s.receipts} receipts` : "set by an operator"})` : ""}{s.why ? ` · ${s.why}` : ""}</p>)}
        </div>
      </section>

      <section id="needs" className="mt-8 grid gap-3 scroll-mt-20">
        <H level={2} sub="What an industry usually needs from each field of work, from 0 to 10. A company with no open job still links to people who do this work.">Field needs · {t.needs.length}</H>
        <ActForm action={setNeedAction} submit="Save the need" tone="dark" className="grid gap-2 md:grid-cols-3 items-end">
          <Field label="Industry"><Select name="industry" required defaultValue=""><option value="">Choose</option>{options}</Select></Field>
          <Field label="Field of work (two letters, such as FE)"><Input name="fieldId" maxLength={2} required /></Field>
          <Field label="Weight, 0 to 10"><Input name="weight" type="number" min={0} max={10} step={0.5} required /></Field>
        </ActForm>
        <div className="grid gap-1 text-[12.5px] max-h-[360px] overflow-auto">{t.needs.map((n) => <p key={`${n.industry}:${n.field_id}`}>{nm(n.industry)} needs {n.field_id} · <b>{Number(n.weight)}</b></p>)}</div>
      </section>

      <section id="pairs" className="mt-8 grid gap-3 scroll-mt-20">
        <H level={2} sub="Two industries that sell to the same customers without competing, such as a gym and a physiotherapist.">Partner pairs · {t.complements.length}</H>
        <ActForm action={setComplementAction} submit="Save the pair" tone="dark" className="grid gap-2 md:grid-cols-4 items-end">
          <Field label="One"><Select name="a" required defaultValue=""><option value="">Choose</option>{options}</Select></Field>
          <Field label="The other"><Select name="b" required defaultValue=""><option value="">Choose</option>{options}</Select></Field>
          <Field label="Weight, 0 to 10"><Input name="weight" type="number" min={0} max={10} step={0.5} required /></Field>
          <Field label="Why, in a line"><Input name="why" maxLength={160} /></Field>
        </ActForm>
        <div className="grid gap-1 text-[12.5px]">{t.complements.map((c) => <p key={`${c.a}+${c.b}`}>{nm(c.a)} + {nm(c.b)} · <b>{Number(c.weight)}</b>{c.why ? ` · ${c.why}` : ""}</p>)}</div>
      </section>
    </Room>
  );
}
