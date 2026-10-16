// The Settings door, in the house style of the ported screens: who you are, which company you act as and in what role, four facts
// about the account with the room each one opens, and the rooms below as anchors. The prototype has no settings page; this is the
// same visual language (a soft room, big figures with a quiet label, chips as doors) applied to the account's own data.
import Link from "next/link";
import { PRoom, Label, Chip } from "@/ui/proto";

export type Fact = { href: string; figure: React.ReactNode; label: string };

export function Hero({ name, email, verified, company, facts, rooms }: {
  name: string | null; email: string; verified: boolean;
  company: { name: string; handle: string; role: string | null } | null;
  facts: Fact[]; rooms: { id: string; label: string }[];
}) {
  return (
    <PRoom tone="soft" className="grid gap-7">
      <div className="grid gap-5">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="w-7 h-7 rounded-[8px] bg-brand grid place-items-center"><span className="w-3 h-3 rounded-full border-2 border-ink" /></span>
          <Label tone="var(--color-brand-ink)" className="tracking-[0.18em]">Your account</Label>
        </div>
        <div className="grid gap-2" style={{ color: "var(--color-brand-ink)" }}>
          <h1 className="font-display font-[800] text-[40px] md:text-[56px] tracking-[-0.04em] leading-[0.92]">Settings</h1>
          <p className="text-[15px] max-w-[60ch]">One place for your account, your company, your privacy and your notifications. Changing anything takes effect on the next screen.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-[20px] bg-surface p-4 grid gap-1 min-w-0">
            <Label tone="var(--color-ink-2)">You are</Label>
            <span className="font-display font-[800] text-[22px] tracking-[-0.03em] leading-tight truncate">{name ?? email}</span>
            <span className="text-[13px] text-ink-2 truncate">{email}{verified ? " · email confirmed" : " · email not confirmed yet"}</span>
          </div>
          <Link href="#companies" className="rounded-[20px] bg-surface p-4 grid gap-1 min-w-0 hover:bg-paper">
            <Label tone="var(--color-ink-2)">Acting as</Label>
            {company ? <>
              <span className="font-display font-[800] text-[22px] tracking-[-0.03em] leading-tight truncate">{company.name}</span>
              <span className="text-[13px] text-ink-2 truncate">@{company.handle}{company.role && ` · ${company.role}`}</span>
            </> : <span className="text-[14px] text-ink-2">No company yet. Join one from an invitation, or start one.</span>}
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {facts.map((f) => (
            <Link key={f.label} href={f.href} className="rounded-[20px] px-4 py-3 grid gap-0.5 hover:bg-surface" style={{ background: "rgba(255,255,255,.55)", color: "var(--color-brand-ink)" }}>
              <span className="font-display font-[800] text-[26px] tracking-[-0.03em] leading-none">{f.figure}</span>
              <span className="text-[12.5px]">{f.label}</span>
            </Link>
          ))}
        </div>
      </div>
      <nav aria-label="Rooms on this page" className="flex gap-2 flex-wrap">
        {rooms.map((r) => <Chip key={r.id} href={`#${r.id}`} tone="quiet" className="bg-surface">{r.label}</Chip>)}
      </nav>
    </PRoom>
  );
}
