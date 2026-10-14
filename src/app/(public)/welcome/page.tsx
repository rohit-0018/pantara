import Link from "next/link";
import { Room, Display, Lead, ButtonLink, Card, Meta } from "@/ui/prim";
import { db } from "@/core/db/client";

export const metadata = { title: "Welcome" };

const STEPS = [
  ["Open", "Posted with a price, a deadline and what done means."],
  ["Held", "Somebody accepted it. The clock runs."],
  ["Delivered", "Done, waiting on the other side's confirmation."],
  ["Both ticked", "Both parties confirmed it."],
  ["Settled", "Both confirmed, and paid."],
];

export default async function Welcome() {
  const fields = await db().selectFrom("fields").select(["id", "name", "hue_solid", "hue_room", "hue_deep"]).orderBy("position").execute();
  return (
    <div className="grid gap-6 pt-2">
      <Room tone="paper" className="grid md:grid-cols-[1.1fr_1fr] gap-8 items-center">
        <div>
          <Display size="hero">Meet Pantara</Display>
          <Lead className="mt-4">Ask anyone for anything. Do anything for anyone. Everyone sees how it went, because both sides have to say so.</Lead>
          <div className="mt-6 flex gap-3 flex-wrap">
            <ButtonLink href="/join">Get started →</ButtonLink>
            <ButtonLink href="/market" tone="quiet">Look around first</ButtonLink>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {fields.map((f) => (
            <div key={f.id} className="rounded-[14px] px-3 py-3 text-[12px] font-semibold min-h-[64px]" style={{ background: f.hue_room, color: f.hue_deep }}>
              <span className="font-mono text-[11px] block">{f.id}</span>{f.name}
            </div>
          ))}
        </div>
      </Room>
      <Room tone="dark">
        <Meta className="text-oink-2">How a job travels</Meta>
        <div className="grid md:grid-cols-5 gap-3 mt-4">
          {STEPS.map(([name, what], i) => (
            <Card key={name} tone="sunk" className="bg-brand-deep2 text-oink">
              <span className="font-mono text-[11px] text-oink-2">{i + 1}</span>
              <div className="font-semibold mt-1">{name}</div>
              <div className="text-[12.5px] text-oink-2 mt-1">{what}</div>
            </Card>
          ))}
        </div>
      </Room>
      <div className="text-[12.5px] text-ink-3 flex gap-4"><Link href="/promises" className="underline">What we promise</Link><Link href="/help" className="underline">Reach a person</Link></div>
    </div>
  );
}
