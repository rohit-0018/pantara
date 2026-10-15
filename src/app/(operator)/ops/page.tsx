import Link from "next/link";
import { opsCounts, dbReachable } from "@/modules/admin/queries";
import { Room, Display, Lead, Card, Meta } from "@/ui/prim";

export const metadata = { title: "Operator" };

export default async function OpsHome() {
  const reach = await dbReachable();
  const c = reach.ok ? await opsCounts() : null;
  const tiles: [string, number, string][] = c ? [
    ["Open faults", c.openFaults, "/ops/faults"], ["Checks waiting", c.pendingChecks, "/ops/checks"], ["Open tickets", c.openTickets, "/ops/tickets"],
    ["Mail not delivered", c.failedMail, "/ops/platform"], ["Background tasks waiting", c.dueJobs, "/ops/platform"], ["Background tasks failed", c.failedJobs, "/ops/platform"],
  ] : [];
  return (
    <Room>
      <Display>Operator</Display>
      <Lead className="mt-2">What needs a person, counted from the database just now.</Lead>
      {!reach.ok && <p className="mt-4 text-[14px] font-semibold text-ink">The database did not answer: {reach.error}. Nothing below is known.</p>}
      <div className="grid md:grid-cols-3 gap-3 mt-5">
        {tiles.map(([label, n, href]) => (
          <Link key={label} href={href} className="block"><Card tone="sunk"><Meta>{label}</Meta><div className="font-display font-[800] text-[32px] tracking-[-0.03em] mt-1">{n}</div></Card></Link>
        ))}
      </div>
    </Room>
  );
}
