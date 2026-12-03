// Pictures on a record or a profile, as a social page shows them (the user, 2026-12-03: "they can add images, biography, past LinkedIn
// etc ... do it like social media"). Pantara does not store a company's or a person's pictures yet, so these are the house's own photographs
// (public/card-bg) and the block wears a Sample tag, as every sample on a profile does (../person/sample.ts). A picture never moves under
// the pointer; only the photo inside its frame leans in a little.
import Image from "next/image";
import "../person/person.css";

const SHOTS = [
  { name: "metropolis", line: "Launch night" },
  { name: "atrium", line: "The studio" },
  { name: "coast", line: "Team offsite" },
  { name: "bridge", line: "Demo day" },
  { name: "forest", line: "Quarter close" },
] as const;

export function Gallery({ title = "Pictures" }: { title?: string }) {
  return (
    <section className="pf-block grid gap-4" aria-label={title}>
      <div className="flex items-center gap-2.5">
        <h2 className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">{title}</h2>
        <span className="pf-sample">Sample</span>
      </div>
      <ul className="rec-gallery">
        {SHOTS.map((s, i) => (
          <li key={s.name} className="rec-shot" style={{ "--i": i } as React.CSSProperties}>
            <Image src={`/card-bg/${s.name}-sm.jpg`} alt={s.line} fill sizes="(min-width: 1024px) 260px, 45vw" className="object-cover" />
            <span className="rec-shot-line">{s.line}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
