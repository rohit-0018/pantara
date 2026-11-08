// The Market's one wide search box, at the head of its left column: a fresh search, no filters carried in. White on purpose: the box
// you type into is the bright thing; its box is itself the focus, so the global ring stays off it (.mk-doorsearch).
import Form from "next/form";

export function MarketSearch({ q }: { q?: string }) {
  return (
    <Form action="/market" scroll={false} role="search" className="flex items-center h-12 rounded-full pl-4 pr-1.5 gap-2" style={{ background: "#fff", color: "#1b1420", boxShadow: "inset 0 0 0 1px var(--color-line)" }}>
      <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 opacity-50"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input key={`q:${q ?? ""}`} name="q" type="search" defaultValue={q ?? ""} maxLength={120} aria-label="Search the market" placeholder="Search jobs" className="mk-doorsearch flex-1 min-w-0 h-full bg-transparent text-[15px] placeholder:text-[color-mix(in_srgb,currentColor_45%,transparent)]" />
      <button type="submit" className="shrink-0 h-9 px-4 rounded-full text-[13.5px] font-semibold cursor-pointer" style={{ background: "#1b1420", color: "#fff" }}>Search</button>
    </Form>
  );
}
