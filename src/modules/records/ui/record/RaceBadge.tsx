// The face a company earned on the Race (Iron at 75, Verdigris at 125, Gold at 200 confirmed jobs; core/faces), drawn as a badge beside
// the Wire's others (client call 2026-11-26: "they've won a race badge"). Its colour key is a small rounded square, never a dot.
import { FACE_TONE } from "@/ui/FaceName";

export function RaceBadge({ face, dim = false }: { face: string; /** not earned yet: drawn quiet, for a picker or an editor */ dim?: boolean }) {
  const t = FACE_TONE[face];
  if (!t) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap ${dim ? "opacity-55" : ""}`}
      style={{ background: `color-mix(in srgb, ${t.ink} 16%, var(--color-surface))`, color: t.write }} title={`${face} face, earned on the Race`}>
      <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: t.ink }} />{face} on the Race
    </span>
  );
}
