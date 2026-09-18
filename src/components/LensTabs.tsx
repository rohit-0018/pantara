"use client";
import * as React from "react";
import Link from "next/link";
import { Icon, type IconName } from "./icons";

/* ⛔ ROUND THREE W14 · "THE LENS COUNTS READ 72 / 112 / 112 BEFORE AND AFTER."
   The composer posts — the card lands, the rows are named — and every figure on
   the page stayed exactly where it was, which is the oldest tell that nothing
   really happened. The counts listen now.

   ⛔ AND THEY DO NOT ALL MOVE, WHICH IS THE INTERESTING PART. Everything and
   Trending read the same readable set, so both go up by one. FOLLOWING DOES
   NOT: that lens reads the people you have confirmed work with, and you are not
   one of them — your own post has never appeared in your own Following feed and
   it does not start now. A reader who writes one post learns what the three
   lenses actually are, from the counters, without being told.

   ⛔ AT REST the served numbers are the true server-side counts. This component
   adds to them; it never gates them. With JavaScript off the tabs are the same
   tabs and the figures are the same figures. */

export type LensSpec = { id: string; name: string; icon: IconName; count: number };

export function LensTabs({ lenses, active, hue }: {
  lenses: LensSpec[];
  active: string;
  hue: { solid: string };
}) {
  const [mine, setMine] = React.useState(0);

  React.useEffect(() => {
    const up = () => setMine((n) => n + 1);
    const down = () => setMine((n) => Math.max(0, n - 1));
    window.addEventListener("pantara:posted", up);
    window.addEventListener("pantara:unposted", down);
    return () => {
      window.removeEventListener("pantara:posted", up);
      window.removeEventListener("pantara:unposted", down);
    };
  }, []);

  return (
    <div className="noscroll fade-x" data-scroller style={{ display: "flex", gap: 8, overflowX: "auto", paddingRight: 30, paddingBottom: 2 }}>
      {lenses.map((l) => {
        const on = active === l.id;
        const n = l.count + (l.id === "following" ? 0 : mine);
        return (
          <Link key={l.id} href={l.id === "global" ? "/wire" : `/wire?lens=${l.id}`} style={{ flex: "0 0 auto" }}>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 8, height: 36, padding: "0 14px",
              borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: 650,
              background: on ? hue.solid : "var(--color-surface)",
              color: on ? "#fff" : "var(--color-ink-2)",
              transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
            }}>
              <Icon name={l.icon} size={15} />
              {l.name}
              <span className="fig" title={mine > 0 && l.id === "following"
                ? "Following reads the people you have worked with. You are not one of them, so your own post is not in it."
                : undefined}
                style={{ fontSize: 11.5, color: on ? "#fff" : "var(--color-ink-3)" }}>
                {n}
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
