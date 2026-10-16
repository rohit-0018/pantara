// The Settings door: who you are, which company you act as and in what role, and four facts about the account, each a door to
// the tab that holds it. The tabs below are the index; this does not repeat them. Plain anchors: a hash change is what moves the tab.
import { PRoom, Label } from "@/ui/proto";

export type Fact = { href: string; figure: React.ReactNode; label: string };

export function Hero({ name, email, verified, company, facts }: {
  name: string | null; email: string; verified: boolean;
  company: { name: string; handle: string; role: string | null } | null;
  facts: Fact[]; rooms?: { id: string; label: string }[];
}) {
  return (
    <PRoom tone="soft" className="grid gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-end">
      <div className="grid gap-4 min-w-0" style={{ color: "var(--color-brand-ink)" }}>
        <h1 className="font-display font-[800] text-[40px] md:text-[52px] tracking-[-0.04em] leading-[0.92]">Settings</h1>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[20px] bg-surface p-4 grid gap-1 min-w-0 text-ink">
            <Label tone="var(--color-ink-2)">You are</Label>
            <span className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-tight truncate">{name ?? email}</span>
            {(name || !verified) && <span className="text-[13px] text-ink-2 truncate">{name ? email : ""}{name && !verified ? " · " : ""}{verified ? "" : "not confirmed yet"}</span>}
          </div>
          <a href="#companies" className="rounded-[20px] bg-surface p-4 grid gap-1 min-w-0 text-ink hover:bg-paper">
            <Label tone="var(--color-ink-2)">Acting as</Label>
            {company ? <>
              <span className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-tight truncate">{company.name}</span>
              <span className="text-[13px] text-ink-2 truncate">@{company.handle}{company.role && ` · ${company.role}`}</span>
            </> : <span className="text-[14px] text-ink-2">No company yet. Join one from an invitation, or start one.</span>}
          </a>
        </div>
      </div>
      <div className="hidden sm:grid grid-cols-2 gap-2" role="group" aria-label="The account at a glance">
        {facts.map((f) => (
          <a key={f.label} href={f.href} className="rounded-[20px] px-4 py-3 grid gap-0.5 bg-surface hover:bg-paper text-ink min-w-0">
            <span className="font-display font-[800] text-[24px] tracking-[-0.03em] leading-none truncate">{f.figure}</span>
            <span className="text-[12.5px] text-ink-2">{f.label}</span>
          </a>
        ))}
      </div>
    </PRoom>
  );
}
