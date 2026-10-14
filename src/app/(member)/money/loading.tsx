// A loading state rather than an empty one while the page waits (SPEC §Every screen · 4). Only on routes that never 404.
export default function Loading() {
  return (
    <div className="grid gap-5 pt-2" role="status" aria-busy="true" aria-label="Loading">
      <div className="rounded-[40px] bg-sunk h-[160px] animate-pulse" />
      <div className="grid md:grid-cols-2 gap-4"><div className="rounded-[20px] bg-sunk h-[120px] animate-pulse" /><div className="rounded-[20px] bg-sunk h-[120px] animate-pulse" /></div>
    </div>
  );
}
