"use client";
// The bars of the bricks Pantara AI is making (client call 2026-11-24, 01:04:44): the same median-time share the chat's piece shows, read only while one runs.
import { useEffect, useState } from "react";
import { workLiveAction } from "@/app/_actions/studio-ai";
import { shareOf } from "@/modules/agent/ui/useWorkLive";

const POLL_MS = 4000;
type Seen = { startedAt: string; typical: number | null };

/** Each running work's share, 0 to 0.95, by work id; polled every 4 s with the tab in view, nothing while none runs. */
export function useRunProgress(workIds: string[]): Record<string, number> {
  const key = workIds.join(",");
  const [seen, setSeen] = useState<Record<string, Seen>>({});
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!key) return;
    const ids = key.split(",");
    let live = true; let busy = false;
    const look = async () => {
      if (document.hidden || busy) return;
      busy = true;
      const got = await Promise.all(ids.map((id) => workLiveAction(id).catch(() => null)));
      busy = false;
      if (!live) return;
      setSeen((s) => ({ ...s, ...Object.fromEntries(got.flatMap((w, i) => (w && w.state === "running" ? [[ids[i]!, { startedAt: w.startedAt, typical: w.typical }]] : []))) }));
      setNow(Date.now());
    };
    void look();
    const poll = window.setInterval(look, POLL_MS);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => { live = false; window.clearInterval(poll); window.clearInterval(tick); };
  }, [key]);
  return Object.fromEntries(workIds.flatMap((id) => (seen[id] ? [[id, shareOf(seen[id].startedAt, seen[id].typical, now)]] : [])));
}
