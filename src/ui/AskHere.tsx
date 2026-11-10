"use client";
// The one door to help from any screen: carries the path so the assistant answers about this page, free (design/09 §screen help).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OPEN_ASSISTANT } from "./assistant-event";

export function AskHere({ className, onOpen }: { className?: string; /** closes what it sits in */ onOpen?: () => void }) {
  const path = usePathname();
  if (!path || path.startsWith("/assistant")) return null;
  // opens the panel and closes the phone's menu sheet it sits in; without a script it is a link to the assistant's page
  return <Link href={`/assistant?about=${encodeURIComponent(path)}`} className={className} onClick={(e) => { e.preventDefault(); e.currentTarget.closest("details")?.removeAttribute("open"); onOpen?.(); window.dispatchEvent(new Event(OPEN_ASSISTANT)); }}>Ask about this page</Link>;
}
