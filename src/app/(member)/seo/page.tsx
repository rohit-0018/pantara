import { EmptyState } from "@/ui/EmptyState";
import { fmtDateTime } from "@/core/when";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { scansOf } from "@/modules/seo/queries";
import { premiumOf } from "@/modules/premium/queries";
import { Room, Display, Lead, Card, Meta, Pill, Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { scanAction, postProposedAction } from "@/app/_actions/seo";
import { stateWord } from "@/ui/labels";

export const metadata = { title: "SEO & GEO" };

export default async function Seo() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo");
  if (!actor.companyId) redirect("/settings");
  const [scans, me] = await Promise.all([scansOf(actor.companyId), premiumOf(actor.companyId)]);
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <Display>SEO & GEO</Display>
        <Lead className="mt-2">A scan of your public footprint: what search engines (SEO) and AI assistants (GEO) can read about you, judged against a checklist, with the fixes proposed as jobs you can post like any other job. {me.plan.features.seo_scan ? "Included in your plan." : "On Standard a scan costs 12 credits, quoted before you commit."}</Lead>
        <ActForm gate={gate()} action={scanAction} submit={me.plan.features.seo_scan ? "Scan" : "Scan · 12 credits"} tone="brand" className="mt-4 grid md:grid-cols-[2fr_1fr_auto] gap-2 items-end">
          <Field label="Your site"><Input name="site" type="url" placeholder="https://" required /></Field>
          <Field label="Markets to check (optional)" hint="Countries or languages, comma-separated, e.g. UK, Portugal."><Input name="markets" placeholder="UK, Portugal" /></Field>
        </ActForm>
      </Room>
      {scans.length === 0 ? <EmptyState title="No scans yet" what="Put your site's address in the box above and the scan reads what engines and assistants can see, judged against the checklist. Fixes come back as jobs you can post." /> : scans.map((s) => (
        <Room key={s.id}>
          <Meta>{s.site} · <Pill>{stateWord("scan", s.state)}</Pill> · {fmtDateTime(s.created_at, tz)}{s.findings && <> · score {s.findings.score}/100</>}</Meta>
          {s.state === "failed" && <p className="mt-2 text-[13.5px] text-disputed-deep">The scan failed: {s.error}. Nothing was guessed in its place.</p>}
          {s.findings && (
            <div className="grid md:grid-cols-2 gap-4 mt-3">
              <div><Meta>Findings</Meta><ul className="mt-2 grid gap-1 text-[13px]">{s.findings.findings.map((f) => <li key={f.key}><Pill className={f.ok ? "" : "bg-line"}>{f.ok ? "passes" : "needs a fix"}</Pill> {f.says}{f.fix && <span className="text-ink-2"> → {f.fix}</span>}</li>)}</ul></div>
              <div>
                <Meta>Proposed jobs · {s.proposed.length}</Meta>
                {s.proposed.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">Nothing to fix: no job is proposed.</p> : (
                  <ActForm gate={gate()} action={postProposedAction} submit="Post the chosen ones" tone="dark" className="mt-2 grid gap-2">
                    <input type="hidden" name="scanId" value={s.id} />
                    {s.proposed.map((p) => <Card key={p.seq} tone="sunk" className="py-2 text-[13px]"><label className="flex gap-2"><input type="checkbox" name="seqs" value={p.seq} defaultChecked /><span><b>{p.title}</b> · {p.field}<ul className="list-disc pl-5 text-ink-2">{p.criteria.map((c) => <li key={c}>{c}</li>)}</ul></span></label></Card>)}
                    <Field label="Price per job (the scan never invents one)"><Input name="price" inputMode="decimal" required /></Field>
                  </ActForm>
                )}
              </div>
            </div>
          )}
        </Room>
      ))}
    </div>
  );
}
