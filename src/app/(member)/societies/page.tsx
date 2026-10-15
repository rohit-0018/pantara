import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { societies } from "@/modules/societies/queries";
import { Room, Display, Lead, Card, Pill, ButtonLink, DemoMark } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { applyAction } from "@/app/_actions/societies";

export const metadata = { title: "Societies" };

export default async function Societies() {
  const actor = await viewer();
  const rows = await societies(actor);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div><Display>Societies</Display><Lead className="mt-2">Rooms with a door: a score bar, a field, an invitation, a vote, or open. Before you apply, the page says whether you clear it.</Lead></div>
          {actor?.companyId && <ButtonLink href="/societies/new">Start a society</ButtonLink>}
        </div>
      </Room>
      {rows.length === 0 ? <EmptyState title="No societies yet" what="Start the first: say what it is for and set its door." next={actor?.companyId ? { label: "Start a society", href: "/societies/new" } : { label: "Join Pantara", href: "/join" }} /> : (
        <div className="grid md:grid-cols-2 gap-3">{rows.map((s) => (
          <Card key={s.id} className="flex flex-col">
            <Link href={`/societies/${s.slug}`} className="font-display font-[800] text-[18px] tracking-[-0.02em] hover:underline">{s.name}</Link>{s.demo && <DemoMark />}
            <div className="text-[12.5px] text-ink-3">{s.member_count} in it · run by {s.owner_name} · door: {({ open: "open to all", score_min: "score bar", field: "a field on the record", invite: "invitation", vote: "members vote" } as Record<string, string>)[s.door_kind] ?? s.door_kind}{s.door_kind === "score_min" && ` ≥ ${(s.door_params as { min?: number }).min}`}{s.door_kind === "vote" && ` (${(s.door_params as { threshold?: number }).threshold} votes)`}</div>
            <p className="text-[13px] text-ink-2 mt-1 line-clamp-3">{s.purpose}</p>
            <div className="mt-auto pt-3 flex items-center gap-2 flex-wrap text-[12.5px]">
              {s.member ? <Pill>you are in</Pill> : s.verdict ? <>
                <Pill>{s.verdict.clears ? (s.verdict.auto ? "you clear the door: join" : "you are invited: apply") : "you do not clear the door yet"}</Pill>
                {s.verdict.gauge && <span className="text-ink-3">needs {s.verdict.gauge.needs}, you have {s.verdict.gauge.value}</span>}
                {s.verdict.clears && <ActForm gate={gate()} action={applyAction} submit="Apply" tone="line" follow={false}><input type="hidden" name="societyId" value={s.id} /></ActForm>}
                {!s.verdict.clears && <span className="text-ink-3">{s.verdict.wouldPass}</span>}
              </> : <span className="text-ink-3">{s.door_description}</span>}
            </div>
          </Card>
        ))}</div>
      )}
    </div>
  );
}
