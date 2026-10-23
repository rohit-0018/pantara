// /with/<your own handle>: a pair needs two companies, so the page says so and lists every company you do share a page with
// (pantara1 pair, "You and you"): a refusal that leaves you on a dead page is only half a refusal.
import Link from "next/link";
import { H } from "@/ui/proto";
import { EmptyState } from "@/ui/EmptyState";
import { IdentitySquare } from "@/ui/IdentitySquare";

type Line = { id: string; handle: string; name: string; kind: "solid" | "dotted"; jobs: number };

export function Alone({ lines }: { lines: Line[] }) {
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      <div className="grid gap-2">
        <H level={1} sub="This page holds what is between you and one other company. Nothing here closes on one tick, so there is no page with yourself.">You and you</H>
      </div>
      {lines.length === 0 ? <EmptyState title="Nobody to share a page with yet" what="A shared page opens with the first job accepted between you and another company." next={{ label: "Open the market", href: "/market" }} /> : (
        <section className="grid gap-3">
          <H>Every company you share a page with · {lines.length}</H>
          <ul className="rounded-[20px] bg-surface overflow-hidden">
            {lines.map((l) => (
              <li key={l.id} className="border-b border-line-2 last:border-b-0">
                <Link href={`/with/${l.handle}`} className="flex items-center gap-3 px-5 py-3 hover:bg-sunk">
                  <IdentitySquare handle={l.handle} size={30} />
                  <span className="text-[14px] font-semibold min-w-0 truncate flex-1">{l.name}</span>
                  <span className="text-[12px] text-ink-3 whitespace-nowrap">{l.kind === "dotted" ? "a vouch, no job yet" : `${l.jobs} ${l.jobs === 1 ? "job" : "jobs"}`}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
