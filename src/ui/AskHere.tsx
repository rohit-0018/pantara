"use client";
// The one door to help from any screen: carries the path so the assistant answers about this page, free (design/09 §screen help).
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AskHere({ className }: { className?: string }) {
  const path = usePathname();
  if (!path || path.startsWith("/assistant")) return null;
  return <Link href={`/assistant?about=${encodeURIComponent(path)}`} className={className}>Ask about this page</Link>;
}
