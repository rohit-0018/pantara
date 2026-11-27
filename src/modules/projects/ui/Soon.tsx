"use client";
// A control placed where Kirill asked for it before the work behind it exists (client call 2026-11-26): pressing it says so in place,
// never a success it did not have.
import { useState } from "react";

export function Soon({ label, className = "", icon }: { label: string; className?: string; icon?: React.ReactNode }) {
  const [said, setSaid] = useState(false);
  return (
    <span className="inline-flex items-center gap-2 flex-wrap">
      <button type="button" onClick={() => setSaid(true)}
        className={`h-8 px-3 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${className}`}>{icon}{label}</button>
      {said && <span role="status" className="text-[12px] font-semibold text-ink-3">Coming soon</span>}
    </span>
  );
}
