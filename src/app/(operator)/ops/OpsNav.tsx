"use client";
// The operator's pages: a row of chips that wraps, and on a phone one menu that names the page you are on (ui/PhoneMenu).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PhoneMenu } from "@/ui/PhoneMenu";
import { Meta } from "@/ui/prim";

export function OpsNav({ pages }: { pages: readonly (readonly [string, string])[] }) {
  const at = (usePathname() ?? "").split("/")[2] ?? "";
  const here = pages.find(([p]) => p === at)?.[1] ?? "All operator pages"; // a page off the list (register checks) is not called Overview
  return (
    <nav aria-label="Operator pages">
      <PhoneMenu label="Operator pages" here={here} className="md:hidden">
        <ul className="grid grid-cols-2 gap-1">{pages.map(([p, label]) => (
          <li key={p}><Link href={`/ops/${p}`} aria-current={p === at ? "page" : undefined} className={`flex items-center min-h-11 px-3 rounded-[14px] text-[14px] font-semibold ${p === at ? "bg-brand-soft text-brand-ink" : "text-ink hover:bg-sunk"}`}>{label}</Link></li>
        ))}</ul>
      </PhoneMenu>
      <div className="hidden md:flex gap-2 flex-wrap items-center text-[12.5px] rise-stagger">
        <Meta className="mr-2">Operator</Meta>
        {pages.map(([p, label]) => <Link key={p} href={`/ops/${p}`} className="ops-chip rounded-full px-3 py-1">{label}</Link>)}
      </div>
    </nav>
  );
}
