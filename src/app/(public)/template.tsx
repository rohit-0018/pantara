// The public pages arrive as a member's do: the split between places (ui/SplitReveal) is the one move, so there is no rise of their own
// (call 2026-11-26: "one consistent animation throughout"); inside a page its sections and cards come in (ui/PageMotion, 2026-12-08).
import { PageMotion } from "@/ui/PageMotion";

export default function PublicTemplate({ children }: { children: React.ReactNode }) {
  return <PageMotion>{children}</PageMotion>;
}
