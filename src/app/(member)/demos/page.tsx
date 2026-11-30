// A local page of looks to choose from (client asks of 2026-11-30, #9: "send me a few demos and I'll choose"): My Work's door as it is now
// and in three new ways, drawn from the viewer's own data. Home's identity line was picked from here (option 1, the pills, now in
// AccountStrip). Not in the navigation; once the user picks the door, the chosen look replaces Hero and this page goes.
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { workBoard } from "@/modules/jobs/work-queries";
import { Hero } from "@/modules/jobs/ui/work/Hero";
import { HeroNext, HeroTiles, HeroHeadline } from "@/modules/jobs/ui/work/HeroLooks";

export const metadata = { title: "Demos", robots: { index: false } };

function Option({ n, name, children }: { n: string; name: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 min-w-0">
      <h3 className="flex items-center gap-2.5 text-[14px] font-semibold text-ink"><span className="grid place-items-center min-w-8 h-8 px-2 rounded-full bg-ink text-paper font-display font-[800] text-[14px]">{n}</span>{name}</h3>
      {children}
    </section>
  );
}

export default async function Demos({ searchParams }: { searchParams: Promise<{ side?: string }> }) {
  const sp = await searchParams;
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/demos");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Demos" />;
  const b = await workBoard(actor.companyId, {}, { side: sp.side === "issued" ? "issued" : sp.side === "held" ? "held" : undefined });
  return (
    <div className="grid gap-14 pt-2 pb-16 min-w-0">
      <header className="grid gap-1.5">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Demos</h1>
        <p className="text-[14px] text-ink-2">Pick one and say its number. Each is drawn from your own data.</p>
      </header>

      <section aria-labelledby="d-work" className="grid gap-6">
        <h2 id="d-work" className="font-display font-[800] text-[22px] tracking-[-0.03em]">My Work: the door at the top</h2>
        <Option n="Now" name="As it is: Which one bites first"><Hero b={b} actor={actor} /></Option>
        <Option n="1" name="Next move: a light card, the job that bites first with its move"><HeroNext b={b} actor={actor} /></Option>
        <Option n="2" name="Tiles: four panels in their own colours"><HeroTiles b={b} actor={actor} /></Option>
        <Option n="3" name="Headline: the dark door, its title the count itself"><HeroHeadline b={b} actor={actor} /></Option>
      </section>
    </div>
  );
}
