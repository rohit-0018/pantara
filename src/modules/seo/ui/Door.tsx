// The door of SEO & GEO (legacy/src/app/seo): the room in its own hue, a band naming what the plan includes, the claim, what is
// already behind it counted from your own scans (or said plainly that there is nothing yet), and the scan form.
import { PRoom, Label, Fig } from "@/ui/proto";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { scanAction } from "@/app/_actions/seo";
import type { SeoBoard } from "../seo-queries";
import { SEO_HUE } from "./hue";

export function Door({ b, included, gate }: { b: SeoBoard; included: boolean; gate: { ok: true } | { ok: false; why: string } }) {
  const w = b.behind;
  return (
    <PRoom tone="hue" hue={SEO_HUE} as="header" flush className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 flex-wrap px-6 md:px-10 py-3" style={{ background: SEO_HUE.deep, color: "var(--color-oink)" }}>
        <span className="text-[11.5px] uppercase tracking-[0.12em] font-bold">Search and answer engines</span>
        <span className="font-mono text-[12px]">{included ? "Included in your plan" : "12 credits a scan"}</span>
      </div>
      <div className="px-6 py-8 md:px-10 md:py-12 grid gap-7">
        <div className="grid gap-4 max-w-[760px]">
          <h1 className="font-display font-[800] tracking-[-0.045em] leading-[0.9] text-[44px] md:text-[72px]">SEO & GEO</h1>
          <p className="text-[15px] md:text-[17px] leading-[1.5]">A scan of your public footprint: what search engines (SEO) and AI assistants (GEO) can read about you, judged against a checklist, with the fixes proposed as jobs you can post like any other job. {included ? "Included in your plan." : "On Standard a scan costs 12 credits, quoted before you commit."}</p>
        </div>
        <div className="grid gap-3 pt-5 max-w-[760px]" style={{ boxShadow: "inset 0 1px 0 var(--room-line)" }}>
          <Label>What is already behind it</Label>
          {b.scans.length === 0 ? <p className="text-[13.5px]">Nothing yet: no site of yours has been scanned, so there is no figure to show.</p> : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              <Fig value={w.sites} label={`site${w.sites === 1 ? "" : "s"} scanned`} size={28} />
              <Fig value={w.score ?? "none yet"} unit={w.score === null ? undefined : "/100"} label="the latest finished scan" size={w.score === null ? 18 : 28} />
              <Fig value={w.failing ?? "none yet"} label={w.checks ? `of ${w.checks} checks need a fix` : "checks that need a fix"} size={w.failing === null ? 18 : 28} />
              <Fig value={w.proposed ?? "none yet"} label="jobs it proposed" size={w.proposed === null ? 18 : 28} />
            </div>
          )}
        </div>
        <ActForm gate={gate} action={scanAction} submit={included ? "Scan" : "Scan · 12 credits"} tone="brand" className="rounded-[20px] bg-surface text-ink p-5 grid md:grid-cols-[2fr_1fr] gap-3 items-end max-w-[960px]">
          <Field label="Your site"><Input name="site" type="url" placeholder="https://" required /></Field>
          <Field label="Markets to check (optional)" hint="Countries or languages, comma-separated, e.g. UK, Portugal."><Input name="markets" placeholder="UK, Portugal" /></Field>
        </ActForm>
      </div>
    </PRoom>
  );
}
