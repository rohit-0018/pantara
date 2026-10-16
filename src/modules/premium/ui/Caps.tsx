// Where you stand against your caps (legacy/src/app/premium/page.tsx "You have reached a limit"): each cap as a bar with your use,
// your plan's notch, and the notch of the next plan that lifts it; then what is holding the slots.
import Link from "next/link";
import { H, Label, Chip } from "@/ui/proto";
import { planHue } from "./plan-hue";
import { capsOf, CAP_NAMES, type CapKey, type PlanRow, type Mine, type Holders } from "./types";

export function Caps({ all, me, holders }: { all: PlanRow[]; me: Mine; holders: Holders }) {
  const keys: CapKey[] = ["open_jobs", "projects", "rooms"];
  const rows = keys.map((k) => {
    const used = me.usage[k]; const cap = me.plan.caps[k];
    const next = all.filter((p) => p.code !== me.plan.code && (capsOf(p)[k] ?? 0) > cap).sort((a, z) => (capsOf(a)[k] ?? 0) - (capsOf(z)[k] ?? 0))[0] ?? null;
    return { k, used, cap, next: next ? { name: next.name, code: next.code, cap: capsOf(next)[k] ?? 0 } : null };
  });
  const reached = rows.some((r) => r.used >= r.cap);
  return (
    <section className="grid gap-3">
      <H sub={reached ? "You have reached a limit. The act that would go over it is refused with the plan named." : "Every cap, with how much of it you use now."}>Where you stand against your caps</H>
      <div className="rounded-[20px] bg-surface p-5 md:p-6 grid gap-6">
        {rows.map((r) => {
          const max = Math.max(r.used, r.cap, r.next?.cap ?? 0, 1) * 1.08;
          const at = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
          const over = r.used >= r.cap;
          return (
            <div key={r.k} className="grid gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-[14px]">{CAP_NAMES[r.k]}</span>
                <span className="font-mono text-[13px]"><b className="text-[17px]" style={{ color: over ? "var(--color-disputed-deep)" : "var(--color-ink)" }}>{r.used}</b> / {r.cap}</span>
              </div>
              <div className="relative h-[34px] overflow-hidden">
                <div className="absolute left-0 right-0 top-[4px] h-2 rounded-full bg-sunk" />
                <div className="absolute left-0 top-[4px] h-2 rounded-full" style={{ width: at(r.used), background: over ? "var(--color-disputed)" : "var(--color-delivered)" }} />
                <span className="absolute top-0 w-[2px] h-4 bg-ink" style={{ left: at(r.cap) }} />
                <span className="absolute top-[18px] text-[11px] font-semibold -translate-x-1/2 whitespace-nowrap" style={{ left: `clamp(28px, ${at(r.cap)}, calc(100% - 28px))` }}>your cap</span>
                {r.next && <><span className="absolute top-0 w-[2px] h-4" style={{ left: at(r.next.cap), background: planHue(r.next.code).deep }} /><span className="absolute top-[18px] text-[11px] font-semibold -translate-x-full whitespace-nowrap" style={{ left: `clamp(90px, calc(${at(r.next.cap)} + 2px), 100%)`, color: planHue(r.next.code).deep }}>{r.next.name}</span></>}
              </div>
              <p className="text-[12.5px] text-ink-2">{r.used} in use, {r.cap} allowed on {me.plan.name}.{r.next ? <> {r.next.name} allows {r.next.cap}.</> : " No plan allows more."}</p>
            </div>
          );
        })}
        <div className="grid gap-1.5">
          <div className="flex items-baseline justify-between gap-3"><span className="font-semibold text-[14px]">Credits</span><span className="font-mono text-[13px]"><b className="text-[17px]">{me.credits}</b> left of {me.plan.creditsMonthly}</span></div>
          <div className="h-2 rounded-full bg-sunk overflow-hidden"><div className="h-full rounded-full" style={{ width: `${Math.min(100, (me.credits / Math.max(1, me.plan.creditsMonthly)) * 100)}%`, background: "var(--color-verified)" }} /></div>
          <p className="text-[12.5px] text-ink-2">They pay for the assistant, the Studio and scans, and renew monthly with your plan.</p>
        </div>
        {(holders.projects.length > 0 || holders.rooms.length > 0) && (
          <div className="flex items-center gap-2 flex-wrap pt-1">
            <Label>Holding the slots</Label>
            {holders.projects.map((p) => <Chip key={p.code} href={`/projects/${p.code}`} hue={{ solid: "var(--color-d-it)", room: "var(--color-d-it-room)", deep: "var(--color-d-it-deep)" }}>{p.title}</Chip>)}
            {holders.rooms.map((s) => <Chip key={s.slug} href={`/societies/${s.slug}`} hue={{ solid: "var(--color-d-fe)", room: "var(--color-d-fe-room)", deep: "var(--color-d-fe-deep)" }}>{s.name}</Chip>)}
          </div>
        )}
        <Link href="/work?side=issued" className="text-[13px] font-semibold hover:underline justify-self-start">See the jobs you have open →</Link>
      </div>
    </section>
  );
}
