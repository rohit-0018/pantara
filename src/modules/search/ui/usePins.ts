"use client";
// The viewer's pins, switched from more than one door (the quick find, the phone's sheet). A press shows at once in every door; the cookie
// keeps it, and a refresh draws the rail with it.
import { startTransition, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { togglePin, writePins, type Pins } from "@/ui/nav-places";
import { PINS_COOKIE } from "@/ui/rail-cookie";

const CHANGED = "pantara:pins";
/** A pin's own animation; the rail's refresh and a row's move to its new group wait for it. */
export const PIN_MS = 420;

export function usePins(drawn: Pins | null): { pins: Pins | null; toggle: (href: string) => void } {
  const [mine, setMine] = useState<Pins | null>(null);
  const router = useRouter();
  useEffect(() => {
    const on = (e: Event) => setMine((e as CustomEvent<Pins>).detail);
    window.addEventListener(CHANGED, on);
    return () => window.removeEventListener(CHANGED, on);
  }, []);
  const pins = mine ?? drawn;
  const toggle = useCallback((href: string) => {
    if (!pins) return;
    const next = togglePin(pins, href);
    document.cookie = `${PINS_COOKIE}=${writePins(next)}; path=/; max-age=31536000; samesite=lax`;
    window.dispatchEvent(new CustomEvent(CHANGED, { detail: next }));
    window.setTimeout(() => startTransition(() => router.refresh()), PIN_MS);
  }, [pins, router]);
  return { pins, toggle };
}
