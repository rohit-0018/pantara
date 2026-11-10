"use client";
// The field spread (prototype · FieldBar): one bar, a segment per field in its own colour, each a door into that field. Two readings,
// both true: where the money is and where the work is. Money is every open job in the viewer's currency, at the day's rate when several
// are open (walkthrough 2026-10-23); the server converts and builds every href.
import Link from "next/link";
import { useState } from "react";
import { ActiveSlide } from "@/ui/fx/ActiveSlide";

export type BarField = { id: string; name: string; n: number; /** open money in the bar's currency, minor units as text */ money: string; hue: string; href: string; on: boolean };

export function FieldBar({ fields, currency, converted }: { fields: BarField[]; currency: string | null; /** jobs priced in other currencies were turned into this one at the day's rate */ converted: boolean }) {
  const [by, setBy] = useState<"money" | "jobs">(currency ? "money" : "jobs");
  const value = (f: BarField) => (by === "money" ? Number(f.money) : f.n);
  const total = fields.reduce((t, f) => t + value(f), 0);
  const shown = fields.filter((f) => value(f) > 0);
  const lead = [...shown].sort((a, z) => value(z) - value(a))[0];
  const active = fields.find((f) => f.on);
  return (
    <div className="grid gap-3 justify-items-center w-full">
      <div className="flex gap-[3px] h-[10px] w-full max-w-[760px]">
        {shown.map((f) => (
          <Link key={f.id} href={f.href} scroll={false} title={`${f.name} · ${f.n} open`} aria-label={`${f.name}, ${f.n} open${f.on ? " (shown)" : ""}`}
            className="block rounded-full min-w-[6px] transition-[flex-grow,opacity] duration-300 hover:scale-y-125" style={{ flexGrow: value(f) / (total || 1), flexBasis: 0, background: f.hue, opacity: active && !f.on ? 0.3 : 1 }} />
        ))}
      </div>
      <div className="flex items-center gap-3 flex-wrap justify-center text-[12.5px]">
        {currency && (
          <span role="group" aria-label="What the width means" className="inline-flex rounded-full p-[3px]" style={{ background: "color-mix(in srgb, var(--room-ink, var(--color-ink)) 8%, transparent)" }}>
            {(["money", "jobs"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setBy(k)} aria-pressed={by === k} className="relative isolate rounded-full px-3 h-7 text-[12px] font-bold" style={by === k ? { color: "var(--color-ink)" } : undefined}>{by === k && <ActiveSlide id="field-bar-by" color="var(--color-surface)" />}{k}</button>
            ))}
          </span>
        )}
        <span>
          Width is {by === "money" ? `what is open in each field${converted ? `, in ${currency} at today's rate` : ""}` : "how many jobs are open in each field"}.
          {lead && total > 0 && <> {lead.name} is {Math.round((value(lead) / total) * 100)}% of it.</>}
        </span>
      </div>
    </div>
  );
}
