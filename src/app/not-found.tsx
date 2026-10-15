import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-[520px] mx-auto mt-10" data-not-found="">
      <p className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">Not found</p>
      <h1 className="font-display font-[800] text-[28px] tracking-[-0.03em] mt-2">There is nothing at this address</h1>
      <p className="text-[14px] text-ink-2 mt-3">The link may be old, or it may point at something you cannot see.</p>
      <div className="mt-5 flex gap-3 text-[13px]"><Link href="/" className="underline">Home</Link><Link href="/market" className="underline">The Market</Link><Link href="/help" className="underline">Help</Link></div>
    </div>
  );
}
