import { hostSettings, dbReachable } from "@/modules/admin/queries";
import { Room, Display, Lead, Card, Mono, Pill } from "@/ui/prim";

export const metadata = { title: "Host settings" };

export default async function HostSettings() {
  const reach = await dbReachable();
  const settings = hostSettings();
  const missing = settings.filter((s) => s.required && !s.present);
  return (
    <Room>
      <Display>Host settings</Display>
      <Lead className="mt-2">Which environment keys are set on this host. Values are never shown.</Lead>
      <Card tone={reach.ok ? "sunk" : "paper"} className="mt-5">
        {reach.ok ? <div className="text-[13.5px]">Database answered in {reach.ms} ms.</div> : <div className="text-[14px] font-semibold text-brand-hi">The database is unreachable: {reach.error}</div>}
      </Card>
      {missing.length > 0 && <p className="mt-4 text-[13.5px] font-semibold">Missing and required in production: {missing.map((m) => m.name).join(", ")}.</p>}
      <div className="grid md:grid-cols-2 gap-2 mt-5">
        {settings.map((s) => (
          <div key={s.name} className="flex items-center justify-between rounded-[12px] bg-sunk px-3 py-2 text-[13px]">
            <Mono>{s.name}</Mono>
            <span><Pill>{s.present ? "set" : "missing"}</Pill>{s.required && <Pill className="ml-1">required</Pill>}</span>
          </div>
        ))}
      </div>
    </Room>
  );
}
