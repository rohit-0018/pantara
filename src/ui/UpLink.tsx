"use client";
// The page's parent in the top bar, which replaced the breadcrumb rows: "up" is not "back" (user 2026-11-16).
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

export type Up = { path: string; href: string; label: string };
let up: Up | null = null;
const subs = new Set<() => void>();
const set = (u: Up | null) => { up = u; subs.forEach((f) => f()); };

export function useUp(): Up | null {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => up, () => null);
}

/** Names this page's parent in the top bar while the page is shown. */
export function SetUp({ href, label }: { href: string; label: string }) {
  const path = usePathname() ?? "/";
  useEffect(() => { set({ path, href, label }); return () => set(null); }, [path, href, label]);
  return null;
}
