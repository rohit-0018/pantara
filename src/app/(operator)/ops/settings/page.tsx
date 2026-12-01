import { hostSettings, dbReachable, platformText } from "@/modules/admin/queries";
import { PLATFORM_TEXTS, STUDIO_TOOLS } from "@/modules/admin/acts/settings";
import { savedStudioTools } from "@/core/agent/switches";
import { sandbox } from "@/core/ports/sandbox";
import { env } from "@/core/env";
import { Room, Display, Lead, Card, Mono, Pill, Meta, Field, Input, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { plans } from "@/modules/premium/queries";
import { capsOf, featuresOf, DEFAULT_FEE_BPS } from "@/core/plan-shape";
import { updatePlanAction, setPlatformTextAction, setStudioToolsAction } from "@/app/_actions/ops";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Host settings" };
/** Thinking is the host's (ENGINE_THINKING), shown here, not switched here */
const thinkingOn = () => env().ENGINE_THINKING;

export default async function HostSettings() {
  await operatorOnly();
  const reach = await dbReachable();
  const settings = hostSettings();
  // with the database away these would throw and hide the one line that says so
  const all = reach.ok ? await plans() : [];
  const [bank, usdc, tools] = reach.ok ? await Promise.all([platformText("bank_details"), platformText("usdc_address"), savedStudioTools()]) : [null, null, null];
  const missing = settings.filter((s) => s.required && !s.present);
  return (
    <Room>
      <Display>Host settings</Display>
      <Lead className="mt-2">Which environment keys are set on this host. Values are never shown.</Lead>
      <Card tone={reach.ok ? "sunk" : "paper"} className="mt-5">
        {reach.ok ? <div className="text-[13.5px]">Database answered in {reach.ms} ms.</div> : <div className="text-[14px] font-semibold text-ink">The database is unreachable: {reach.error}</div>}
      </Card>
      {missing.length > 0 && <p className="mt-4 text-[13.5px] font-semibold">Missing and required in production: {missing.map((m) => m.name).join(", ")}.</p>}
      <div className="grid md:grid-cols-2 gap-2 mt-5">
        {settings.map((s) => (
          // a required key that is missing is drawn in the dispute colour, not like a set one (26 V-39)
          <div key={s.name} className={`flex items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-[13px] ${s.required && !s.present ? "bg-disputed-room text-disputed-deep" : "bg-sunk"}`}>
            <Mono className="[overflow-wrap:anywhere] min-w-0">{s.name}</Mono>
            <span className="shrink-0"><Pill hue={s.present ? { room: "var(--color-verified-room)", deep: "var(--color-verified-deep)" } : s.required ? { room: "var(--color-disputed)", deep: "#fff" } : undefined}>{s.present ? "Set" : "Missing"}</Pill>{s.required && <Pill className="ml-1">Required</Pill>}</span>
          </div>
        ))}
      </div>
      {tools && <div className="mt-8">{/* the Studio's costly tools, switched with no deploy (design/31) */}
        <Meta>Studio tools · on or off</Meta>
        <p className="text-[13px] text-ink-3 mt-1">Every Studio turn reads these within 30 seconds. An off tool is not offered to the model at all.</p>
        <ActForm action={setStudioToolsAction} submit="Save Studio tools" tone="dark" follow={false} className="mt-3 grid gap-2 max-w-[640px]">
          {(["code", "workspace", "fetch"] as const).map((k) => (
            <label key={k} className="flex items-start gap-2.5 text-[13.5px]">
              <input type="checkbox" name={k} defaultChecked={tools[k]} className="mt-1" />
              <span><span className="font-semibold">{STUDIO_TOOLS[k].label}</span>{(k === "code" || k === "workspace") && !sandbox() ? " (off on this host: no E2B_API_KEY)" : ""}<span className="block text-ink-3 text-[12.5px]">{STUDIO_TOOLS[k].hint}</span></span>
            </label>
          ))}
          <input type="hidden" name="thinking" value={tools.thinking ? "on" : ""} />
        </ActForm>
        <p className="mt-3 text-[13px] text-ink-2"><span className="font-semibold">{STUDIO_TOOLS.thinking.label}: {thinkingOn() ? "on" : "off"}</span>, set by <Mono>ENGINE_THINKING</Mono> on the host ({thinkingOn() ? "false" : "true"} turns it {thinkingOn() ? "off" : "on"}). {STUDIO_TOOLS.thinking.hint}</p>
      </div>}
      {reach.ok && <div className="mt-8">{/* never an empty form over details that could not be read: saving it would wipe them */}
        <Meta>{PLATFORM_TEXTS.bank_details.label}</Meta>
        <p className="text-[13px] text-ink-3 mt-1">{PLATFORM_TEXTS.bank_details.hint}</p>
        <ActForm action={setPlatformTextAction} submit="Save bank details" tone="dark" follow={false} className="mt-3 grid gap-2 max-w-[640px]">
          <input type="hidden" name="key" value="bank_details" />
          <Field label="Account details, as the payer should read them"><Textarea name="value" defaultValue={bank ?? ""} rows={3} maxLength={1000} placeholder="Pantara Ltd · sort code 12-34-56 · account 12345678 · IBAN GB00 …" /></Field>
        </ActForm>
        <Meta className="mt-10">{PLATFORM_TEXTS.usdc_address.label}</Meta>{/* air after the save button above (26 V-39) */}
        <p className="text-[13px] text-ink-3 mt-1">{PLATFORM_TEXTS.usdc_address.hint}</p>
        <ActForm action={setPlatformTextAction} submit="Save USDC address" tone="dark" follow={false} className="mt-3 grid gap-2 max-w-[640px]">
          <input type="hidden" name="key" value="usdc_address" />
          <Field label="Network and address, as the payer should read them"><Textarea name="value" defaultValue={usdc ?? ""} rows={2} maxLength={1000} placeholder="USDC on Base · 0x…" /></Field>
        </ActForm>
      </div>}
      <div className="mt-8">
        <Meta>Plans · what each costs and allows</Meta>
        <p className="text-[13px] text-ink-3 mt-1">Prices are in pence. Companies on a plan feel a change on their next act; nothing is cached.</p>
        <div className="grid gap-3 mt-3">{all.map((p) => { const caps = capsOf(p.caps); const f = featuresOf(p.features); return (
          <Card key={p.code} tone="sunk">
            <ActForm action={updatePlanAction} submit={`Save ${p.name}`} tone="dark" follow={false} className="grid md:grid-cols-4 gap-2 items-end">
              <input type="hidden" name="code" value={p.code} />
              <Field label="Name"><Input name="name" defaultValue={p.name} maxLength={40} /></Field>
              <Field label={`Monthly, in ${p.currency === "GBP" ? "pence" : "cents"} (${p.currency})`}><Input name="monthlyMinor" inputMode="numeric" defaultValue={p.monthly_minor.toString()} /></Field>
              <Field label={`Six months at once, in ${p.currency === "GBP" ? "pence" : "cents"}`} hint="0: no six-month option"><Input name="sixMonthsMinor" inputMode="numeric" defaultValue={p.six_months_minor?.toString() ?? "0"} /></Field>
              <Field label="Credits a month"><Input name="creditsMonthly" inputMode="numeric" defaultValue={String(p.credits_monthly)} /></Field>
              <Field label="Credits once, to try" hint="Given once in a company's life"><Input name="creditsOnce" inputMode="numeric" defaultValue={String(p.credits_once)} /></Field>
              <Field label={`USDC escrow fee, in basis points (${DEFAULT_FEE_BPS} = ${DEFAULT_FEE_BPS / 100}%); every other job pays the take rate, 12% then 6%, on top`}><Input name="feeBps" inputMode="numeric" defaultValue={String(f.fee_bps)} /></Field>
              <Field label="Open jobs at once" hint="A number, or no limit"><Input name="openJobs" defaultValue={Number.isFinite(caps.open_jobs) ? String(caps.open_jobs) : "no limit"} /></Field>
              <Field label="Open projects at once" hint="A number, or no limit"><Input name="projects" defaultValue={Number.isFinite(caps.projects) ? String(caps.projects) : "no limit"} /></Field>
              <Field label="Societies a company belongs to" hint="A number, or no limit"><Input name="rooms" defaultValue={Number.isFinite(caps.rooms) ? String(caps.rooms) : "no limit"} /></Field>
              <label className="flex items-center gap-2 text-[13px] pb-3"><input type="checkbox" name="seoScan" defaultChecked={!!f.seo_scan} /> Business analytics, SEO & GEO (House only in the Plans doc)</label>
            </ActForm>
          </Card>); })}</div>
      </div>
    </Room>
  );
}
