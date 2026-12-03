// Which project an analysis was opened for (the user, 2026-12-03: "after we click SEO GEO, with reference to the project we clicked
// before"): a slim line above the page, the project's mark and name, and the way back to its analyses. The reading itself is the company's
// (one site, one set of AI answers); the line keeps the project the member came from in view.
import Link from "next/link";

export function ForProject({ p }: { p: { id: string; title: string; hue: string } }) {
  return (
    <div className="arrive flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[16px] border border-line bg-surface px-3.5 py-2.5">
      {/* the project's mark as Business analytics draws it: its first letter on a tint of its colour (modules never import each other) */}
      <span aria-hidden className="hue-ink shrink-0 grid place-items-center size-7 rounded-[9px] font-display font-[800] text-[12px] uppercase" style={{ background: `color-mix(in srgb, ${p.hue} 20%, var(--color-surface))`, "--hue-ink": p.hue } as React.CSSProperties}>{p.title.trim()[0] ?? "·"}</span>
      <span className="min-w-0 flex-1 text-[13px] text-ink-2">For <b title={p.title} className="font-semibold text-ink">{p.title}</b></span>
      <Link href={`/seo?project=${p.id}`} className="text-[12.5px] font-semibold text-ink underline-offset-2 hover:underline">Its other analyses</Link>
    </div>
  );
}
