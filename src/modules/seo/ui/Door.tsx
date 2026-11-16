// The door of SEO & GEO (legacy/src/app/seo): the room in its own hue, a band naming what the plan includes, the claim, what is
// already behind it counted from your own scans, and the scan form; a plan without SEO & GEO (only House has it) gets the way to House.
import { PRoom, Label, Fig } from "@/ui/proto";
import { Field, Input } from "@/ui/prim";
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { scanAction } from "@/app/_actions/seo";
import type { SeoBoard } from "../seo-queries";
import { SEO_HUE } from "./hue";
import { Tilt } from "@/ui/fx/Tilt";

export function Door({ b, included, gate, site }: { b: SeoBoard; included: boolean; gate: { ok: true } | { ok: false; why: string }; /** carried from a project's page */ site?: string }) {
  const w = b.behind;
  return (
    <PRoom tone="hue" hue={SEO_HUE} as="header" flush className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 flex-wrap px-6 md:px-10 py-3" style={{ background: SEO_HUE.deep, color: "var(--color-oink)" }}>
        <span className="text-[11.5px] uppercase tracking-[0.12em] font-bold flex items-center gap-2"><span aria-hidden className="size-2 rounded-full bg-brand" />Search and answer engines</span>
        {included && <span className="font-mono text-[12px] rounded-full bg-brand text-ink font-bold px-2.5 py-0.5">Included in your plan</span>}
      </div>
      <div className="px-6 py-8 md:px-10 md:py-12 grid gap-7">
        <div className="grid gap-4 max-w-[760px]">
          <h1 className="font-display font-[800] tracking-[-0.045em] leading-[0.9] text-[44px] md:text-[72px]">SEO &amp; GEO</h1>
          <p className="text-[15px] md:text-[17px] leading-[1.5]"><b>SEO & GEO.</b> What search engines and AI assistants can read about your site, checked against a list, with each fix offered as a job you can post.</p>
        </div>
        {included ? (
          <ActForm gate={gate} action={scanAction} submit="Scan" tone="brand" className="rounded-[20px] bg-surface text-ink p-5 grid md:grid-cols-[2fr_1fr] gap-3 items-start max-w-[960px]">
            <Field label="Your site"><Input name="site" type="url" placeholder="https://" required defaultValue={site} /></Field>
            <Field label="Markets to check (optional)" hint="Countries or languages, comma-separated."><Input name="markets" placeholder="UK, Portugal" /></Field>
          </ActForm>
        ) : ( // House only (Plans doc): the door says so and where to get it, instead of a form that would be refused
          <div className="rounded-[20px] bg-surface text-ink p-5 grid gap-3 max-w-[960px]">
            <p className="text-[14.5px] leading-[1.5]"><b>Business analytics is part of House.</b> Your plan does not include scans{b.scans.length ? "; the scans you made before stay below" : ""}.</p>
            <Link href="/premium#plan-house" className="btn-depth btn-dark justify-self-start inline-flex items-center gap-2 min-h-10 px-5 rounded-full bg-ink text-paper text-[13.5px] font-semibold hover:opacity-90">See House on Plans <span aria-hidden>→</span></Link>
          </div>
        )}
        {b.scans.length > 0 && ( // with no scan the page's empty state says so once, under the form
          <Tilt max={4} className="relative grid gap-3 rounded-[24px] bg-surface text-ink p-5 md:p-6 max-w-[860px]" style={{ boxShadow: `inset 0 4px 0 ${SEO_HUE.solid}, var(--lift-2)` }}>
            <span aria-hidden className="absolute inset-0 rounded-[inherit] fx-sheen" />
            <Label tone={SEO_HUE.deep}>What is already behind it</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              <Fig value={w.sites} label={`site${w.sites === 1 ? "" : "s"} scanned`} size={36} />
              <Fig value={w.score ?? "none yet"} unit={w.score === null ? undefined : "/100"} tone={SEO_HUE.deep} label="the latest finished scan" size={w.score === null ? 18 : 36} />
              <Fig value={w.failing ?? "none yet"} label={w.checks ? `of ${w.checks} checks need a fix` : "checks that need a fix"} size={w.failing === null ? 18 : 36} tone={w.failing ? "var(--color-disputed-deep)" : undefined} />
              <Fig value={w.proposed ?? "none yet"} label="jobs it proposed" size={w.proposed === null ? 18 : 36} />
            </div>
          </Tilt>
        )}
      </div>
    </PRoom>
  );
}
