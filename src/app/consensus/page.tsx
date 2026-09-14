import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Doorway } from "@/components/Doorway";
import { Room, Shelf } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, Money, DomainMark } from "@/components/prim";
import { SpringNum, Area, Columns, StackBar } from "@/components/draw";
import { Cartogram } from "@/components/Cartogram";
import { SavedViews } from "@/components/SavedViews";
import { demandTemperature, priceReference, fillVelocity, regulatoryReach, refusals, settledSeries, THIN } from "@/lib/consensus";
import { DOMAINS, DOMAIN_BY_ID } from "@/lib/taxonomy";
import { BRICKS } from "@/lib/seed";
import { DOMAIN_HUE, SURFACE_HUE } from "@/lib/palette";
import { gbp, compact } from "@/lib/fmt";
import type { DomainId } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function Consensus({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const focus = one(sp, "d") as DomainId | undefined;
  const hue = focus ? DOMAIN_HUE[focus] : SURFACE_HUE.consensus;

  const demand = demandTemperature();
  const price = priceReference();
  const velocity = fillVelocity();
  const reach = regulatoryReach();
  const refs = refusals();
  const series = settledSeries(focus ?? null, 26);

  const rows = DOMAINS.map((d) => ({
    d,
    dem: demand.rows.find((x) => x.domain === d.id)!,
    pri: price.find((x) => x.domain === d.id)!,
    vel: velocity.find((x) => x.domain === d.id)!,
    spark: settledSeries(d.id, 14).map((s) => s.value),
  })).sort((a, z) => z.pri.median - a.pri.median);

  const thin = price.filter((p) => p.thin).length;
  const settled = BRICKS.filter((b) => b.state === "settled");

  return (
    <Shell title="The Consensus" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          shape="doctrine"
          tone="dark" lit
          eyebrow="The Consensus"
          icon="consensus"
          hue={hue}
          job={<>What everything<br />actually costs</>}
          fact="From work finished and confirmed here. Off-platform settlements never enter these numbers."
          state={[
            { figure: String(settled.length), label: "settlements in the distribution" },
            { figure: String(BRICKS.filter((b) => b.state === "open").length), label: "unclaimed right now" },
            { figure: String(thin), label: "fields too thin to price" },
          ]}
          ways={[
            { href: "/consensus/prices", name: "What a field pays", icon: "money", figure: String(price.filter((p) => !p.thin).length), label: "fields with enough rows", accent: "var(--color-brand)" },
            { href: "/consensus/prices", name: "How fast it gets taken", icon: "clock", figure: String(velocity.length), label: "fields timed" },
            { href: "/consensus/views", name: "Your saved views", icon: "eye", figure: String(price.filter((p) => !p.thin).length), label: "you can pin" },
            { href: "/consensus/limits", name: "What it cannot tell you", icon: "close", figure: String(refs.length + 1), label: "questions it refuses to answer", accent: "var(--color-delivered)" },
          ]}
        />
      </div>
      <style>{`
        @media (max-width: 1000px) { .cons-2 { grid-template-columns: minmax(0,1fr) !important; } }
        @media (max-width: 620px) { .cons-fn { grid-template-columns: minmax(0,1fr) !important; } }
      `}</style>
    </Shell>
  );
}

function Big({ v, l, hue }: { v: number; l: string; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} size={34} weight={800} display tone={hue} />
      <span style={{ fontSize: 12, color: "var(--color-oink-2)", maxWidth: "16ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}

function Cell({ l, v, note }: { l: string; v: string; note: string }) {
  return (
    <div style={{ display: "grid", gap: 2 }}>
      <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--color-ink-3)" }}>{l}</span>
      <span className="fig" style={{ fontSize: 17, fontWeight: 700 }}>{v}</span>
      <span style={{ fontSize: 11, color: "var(--color-ink-4)" }}>{note}</span>
    </div>
  );
}
