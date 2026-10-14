// Operator surfaces: 404 for anybody who is not an operator (SPEC §Administration · 8, U6).
import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { Meta } from "@/ui/prim";

const PAGES = [["", "Overview"], ["faults", "Faults"], ["checks", "Checks"], ["tickets", "Tickets"], ["reports", "Reports"], ["money", "Money"], ["members", "Members"], ["invites", "Invites"], ["audit", "Audit"], ["settings", "Host"], ["platform", "Platform"]] as const;

export default async function OpsLayout({ children }: { children: React.ReactNode }) {
  const actor = await viewer();
  if (!actor?.operator) notFound();
  return (
    <div className="grid gap-5 pt-2">
      <nav className="flex gap-2 flex-wrap items-center text-[12.5px]">
        <Meta className="mr-2">Operator</Meta>
        {PAGES.map(([p, label]) => <Link key={p} href={`/ops/${p}`} className="rounded-full bg-sunk px-3 py-1 hover:bg-line">{label}</Link>)}
      </nav>
      {children}
    </div>
  );
}
