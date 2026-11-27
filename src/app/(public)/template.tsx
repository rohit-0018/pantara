// The public pages arrive as a member's do: the split between places (ui/SplitReveal) is the one move, so there is no rise of their own
// (call 2026-11-26: "one consistent animation throughout").
export default function PublicTemplate({ children }: { children: React.ReactNode }) {
  return <div className="min-w-0">{children}</div>;
}
