"use client";
import * as React from "react";
import { usePathname } from "next/navigation";

/* Arrival between places. The key on the pathname remounts the element so the
   CSS animation replays on every route change — and because it is CSS, the
   served HTML carries no opacity:0 and a page with JavaScript switched off is
   still fully visible. */
export function PageIn({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div key={path} className="arrive" style={{ ["--rise" as string]: "10px", minHeight: "100%" }}>
      {children}
    </div>
  );
}
