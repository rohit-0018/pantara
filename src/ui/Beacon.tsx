"use client";
// Every page a person opens, as one beacon per navigation (design/41): the path only, which the server turns into a route with no ids.
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function Beacon() {
  const path = usePathname();
  useEffect(() => {
    if (!path || path.startsWith("/ops")) return; // operators' own screens are not product use
    try {
      const body = JSON.stringify({ kind: "page", path });
      if (!navigator.sendBeacon?.("/api/activity", new Blob([body], { type: "application/json" }))) void fetch("/api/activity", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
    } catch { /* never in the way */ }
  }, [path]);
  return null;
}
