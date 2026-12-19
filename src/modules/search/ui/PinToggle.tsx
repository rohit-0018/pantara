"use client";
// Pin to the rail, or unpin from it, from Everywhere you can get to (client 2026-11-30: "pin or unpin, pinned ones stay in the left rail"):
// the pin in a place's top right corner, and at the end of each page inside one. The ten start pinned; a page inside or an account door
// pinned joins them at the foot of the rail. The quick find holds the pins (./QuickFind) and keeps them in a cookie, so every page draws
// the rail with them; outside it (/search) there is no pin. The phone's sheet (ui/PhoneSheet) holds the same pins, always in view.
import { createContext, useContext, useState } from "react";
import { canPin, isPinned, type Pins } from "@/ui/nav-places";
import { Icon } from "@/ui/icons";

export const PinsContext = createContext<{ pins: Pins; toggle: (href: string) => void } | null>(null);

export function PinToggle({ href, name, className = "", phone = false }: { href: string; name: string; className?: string; /** in the phone's sheet: a 44 px press, never waiting for a hover */ phone?: boolean }) {
  const c = useContext(PinsContext);
  // the press plays once, on this pin only (the user, 2026-12-03: "change the pin animation"): pinned, it snaps down with a ring going out;
  // unpinned, it lifts off. Never on open, where every pinned place would play it at once
  const [flash, setFlash] = useState<"on" | "off" | null>(null);
  if (!c || !canPin(href)) return null; // a view inside a page (its query or anchor) opens, it is not pinned
  const on = isPinned(c.pins, href);
  return (
    // hidden until the card is under the pointer, unless it is pinned
    <button type="button" data-on={on || undefined} data-flash={flash ?? undefined} aria-pressed={on} onAnimationEnd={() => setFlash(null)}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setFlash(on ? "off" : "on"); c.toggle(href); }}
      aria-label={`${on ? "Unpin" : "Pin"} ${name}${phone ? "" : on ? " from the rail" : " to the rail"}`} title={phone ? undefined : on ? "Unpin from the rail" : "Pin to the rail"}
      className={`pin-toggle ${phone ? "size-11 shrink-0 opacity-100" : "max-md:hidden size-7"} z-10 grid place-items-center rounded-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ink ${className}`}>
      <span aria-hidden className="pin-glyph grid"><Icon name="pin" size={phone ? 17 : 14} /></span>
    </button>
  );
}
