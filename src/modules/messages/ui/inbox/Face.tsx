// A conversation's face, round as a messenger draws it, the same in the list, the thread's head, beside a bubble and in a new chat's
// opening: the company you talk to wears its own mark (its logo, else its identity square), for a direct thread and a job room alike;
// a society is a group, so it keeps a lettered stamp in its own hue. Decoration: the name is always said beside it.
import { CompanyMark } from "@/ui/CompanyMark";

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

export function Face({ kind, name, other, size = 52 }: { kind: string; name: string; other?: { handle: string; logo?: string | null } | null; size?: number }) {
  if ((kind === "direct" || kind === "job") && other) {
    return <span aria-hidden className="grid shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size }}><CompanyMark handle={other.handle} logo={other.logo} size={size} /></span>;
  }
  const hue = kind === "society" ? { bg: "var(--color-d-gr-room)", fg: "var(--color-d-gr-deep)" } : { bg: "var(--color-held-room)", fg: "var(--color-held-deep)" };
  return <span aria-hidden className="grid shrink-0 place-items-center rounded-full font-display font-[800]" style={{ width: size, height: size, background: hue.bg, color: hue.fg, fontSize: Math.round(size * 0.36) }}>{initials(name)}</span>;
}
