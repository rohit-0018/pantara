// Operator surfaces: 404 for anybody who is not an operator (SPEC §Administration · 8, U6).
import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { Meta } from "@/ui/prim";
import { isDbDown } from "@/core/db/down";
import { DbDown, dbDownCode } from "@/ui/DbDown";
import "./ops.css";

// never indexed, and not named in robots.txt either: a Disallow line would tell the world the address (26 C-29; SPEC L523)
export const metadata = { robots: { index: false, follow: false } };

const PAGES = [["", "Overview"], ["faults", "Faults"], ["activity", "Activity"], ["checks", "Checks"], ["tickets", "Tickets"], ["reports", "Reports"], ["money", "Money"], ["members", "Members"], ["people", "People"], ["rooms", "Rooms"], ["invites", "Invites"], ["templates", "Templates"], ["industries", "Industries"], ["synergy", "Synergy"], ["audit", "Audit"], ["settings", "Host"], ["platform", "Platform"]] as const;

export default async function OpsLayout({ children }: { children: React.ReactNode }) {
  // the root layout catches an outage first; this stands if that ever changes, so an operator page never shows the bare crash (G.md D6)
  let actor;
  try { actor = await viewer(); } catch (e) { if (!isDbDown(e)) throw e; return <DbDown code={await dbDownCode(e, "page:/ops")} />; }
  if (!actor?.operator) notFound();
  return (
    <div className="grid gap-5 pt-2 ops-shell">
      <nav className="flex gap-2 flex-wrap items-center text-[12.5px] rise-stagger">
        <Meta className="mr-2">Operator</Meta>
        {PAGES.map(([p, label]) => <Link key={p} href={`/ops/${p}`} className="ops-chip rounded-full px-3 py-1">{label}</Link>)}
      </nav>
      {children}
    </div>
  );
}
