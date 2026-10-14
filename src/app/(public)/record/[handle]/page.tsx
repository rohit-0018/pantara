import { notFound, permanentRedirect } from "next/navigation";
import { viewer } from "@/core/session";
import { recordFor } from "@/modules/records/queries";
import { Room, Display, Lead, Card, Meta, Pill, DemoMark } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";

export default async function Record({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  if (!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(handle)) notFound();
  const actor = await viewer();
  const r = await recordFor(handle.toLowerCase(), actor);
  if (!r) notFound();
  if (r.redirectedFrom) permanentRedirect(`/record/${r.company.handle}`);
  const c = r.company;
  return (
    <div className="grid gap-6 pt-2">
      <Room>
        <Meta>{c.kind === "individual" ? "Individual" : "Company"} · @{c.handle}{c.state !== "active" && <> · {c.state}</>}</Meta>
        <Display className="mt-1">{c.name}{c.demo && <DemoMark />}</Display>
        <Lead className="mt-2">{[c.trade, c.location, c.size && `${c.size} people`].filter(Boolean).join(" · ") || "No trade or place given yet."}</Lead>
        {c.description && <p className="text-[14px] text-ink-2 mt-4 max-w-[70ch] whitespace-pre-wrap">{c.description}</p>}
        {r.fields.length > 0 && <div className="mt-4 flex gap-1.5 flex-wrap">{r.fields.map((f) => <Pill key={`${f.id}-${f.kind}`} hue={{ room: f.hue_room, deep: f.hue_deep }}>{f.name}{f.kind === "wanted" && " · wants"}</Pill>)}</div>}
        <div className="mt-4 text-[12.5px] text-ink-3">Since {new Date(c.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" })} · {r.people} {r.people === 1 ? "person" : "people"}{!c.in_directory && r.viewerIsMember && " · not listed in the directory"}</div>
      </Room>
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <Meta>Deliveries</Meta>
          <EmptyState title="Nothing confirmed yet" what="A line appears here when a counterparty confirms a job was done. The company cannot write one itself." />
        </Card>
        <Card>
          <Meta>Score</Meta>
          <div className="font-display font-[800] text-[44px] tracking-[-0.04em] mt-1">{c.score}</div>
          <p className="text-[13px] text-ink-2">Out of 100. Identity, profile, deliveries and paying on time; nothing self-reported counts past 50.</p>
        </Card>
      </div>
    </div>
  );
}
