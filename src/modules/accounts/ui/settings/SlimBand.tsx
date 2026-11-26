"use client";
// The Settings head shrunk to one line (flat on the surface since 2026-11-25, as the head is) once it has scrolled away (revamp canvas, board 2): who you are, the company you act as, and how
// much is left to set up with the next step's button, so a long room never loses who it is changing. Fixed over the page, so it moves nothing.
import { stateWord } from "@/ui/labels";
import { useEffect, useState } from "react";

export function SlimBand({ watch, name, initials, company, done, total, next }: {
  /** the id of the full band it stands in for */ watch: string; name: string; initials: string;
  company: { name: string; role: string | null } | null; done: number; total: number; next: { label: string; act: string; href: string } | null;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = document.getElementById(watch);
    if (!el) return;
    // shown once the full band is wholly above the screen; back off as soon as any of it returns
    const io = new IntersectionObserver(([e]) => setShown(!e!.isIntersecting && e!.boundingClientRect.bottom < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [watch]);
  return (
    <div aria-hidden={!shown} inert={!shown} className={`fixed top-2 inset-x-0 md:left-[var(--rail-w,72px)] z-30 pointer-events-none transition-[opacity,transform] duration-200 motion-reduce:transition-none ${shown ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"}`}>
      <div className="mx-auto w-full max-w-[1600px] px-4 md:px-6">
        <div className={`h-14 md:h-16 rounded-[20px] md:rounded-[24px] bg-surface/95 backdrop-blur-md border border-line shadow-[var(--lift-1)] text-ink-2 flex items-center gap-3 md:gap-3.5 pl-2.5 pr-2.5 md:px-5 text-[13.5px] min-w-0 ${shown ? "pointer-events-auto" : ""}`}>
          <span aria-hidden className="grid place-items-center shrink-0 size-9 rounded-[11px] bg-brand text-[#1b1420] font-display font-[800] text-[14px]">{initials}</span>
          <span className="min-w-0 flex-1 truncate"><b className="text-ink font-semibold">{name}</b>{company && <span className="hidden sm:inline"> acting as {company.name}{company.role && ` · ${stateWord("role", company.role)}`}</span>}</span>
          <span className="shrink-0 text-[12.5px] whitespace-nowrap"><b className="font-display font-[800] text-[16px] text-ink">{done}</b> of {total} done</span>
          {next && <a href={next.href} className="shrink-0 inline-flex items-center h-8 px-3 rounded-full text-[13px] font-semibold bg-brand text-[#1b1420] whitespace-nowrap">{next.act}<span className="sr-only">: {next.label.toLowerCase()}</span></a>}
        </div>
      </div>
    </div>
  );
}
