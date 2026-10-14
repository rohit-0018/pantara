import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { recordFor } from "@/modules/records/queries";
import { Room, Display, Lead, Mono } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";

export default async function History({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const actor = await viewer();
  const r = await recordFor(handle.toLowerCase(), actor);
  if (!r) notFound();
  const tz = actor?.settings.timezone ?? "Europe/London";
  return (
    <div className="grid gap-5 pt-2 max-w-[760px]">
      <Room>
        <Display>How the score moved</Display>
        <Lead className="mt-2"><Link className="underline" href={`/record/${r.company.handle}`}>{r.company.name}</Link> · every change is a row naming what caused it.</Lead>
        {!r.score ? <p className="mt-4 text-[13px] text-ink-3">The score is shown to {r.company.score_audience} only.</p> : r.scoreHistory.length === 0 ? <div className="mt-5"><EmptyState title="It has not moved yet" what="The first confirmed job, identity check or profile ground writes the first row." /></div> : (
          <table className="mt-5 w-full text-[13px]"><thead><tr className="text-left text-ink-3"><th className="py-1">When</th><th>Score</th><th>Identity</th><th>Profile</th><th>Delivery</th><th>Paying</th><th>Cause</th></tr></thead>
            <tbody>{r.scoreHistory.map((h, i) => <tr key={i} className="border-t border-line"><td className="py-1.5">{new Date(h.at).toLocaleString("en-GB", { timeZone: tz, dateStyle: "medium", timeStyle: "short" })}</td><td className="font-semibold">{h.score}</td><td>{h.components.identity?.points}</td><td>{h.components.profile?.points}</td><td>{h.components.delivery?.points}</td><td>{h.components.paying?.points}</td><td>{h.cause_event_id ? <Mono>{h.cause_event_id.slice(-8)}</Mono> : "recompute"}</td></tr>)}</tbody>
          </table>
        )}
      </Room>
    </div>
  );
}
