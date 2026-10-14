export default function Loading() {
  return (
    <div className="grid gap-6 pt-2" aria-busy="true" aria-label="Loading">
      <div className="rounded-[40px] bg-sunk h-[220px] animate-pulse" />
      <div className="grid md:grid-cols-2 gap-4"><div className="rounded-[20px] bg-sunk h-[160px] animate-pulse" /><div className="rounded-[20px] bg-sunk h-[160px] animate-pulse" /></div>
    </div>
  );
}
