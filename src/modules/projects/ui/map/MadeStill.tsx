"use client";
// A made brick shows what was made on it (Checklist 34.4: "the finished work appears on the brick"): the logo, the picture or the site's
// mark, read as the Made for this project strip reads it. Nothing until the piece is read, and nothing for a piece that is not done.
import { Thumb } from "@/modules/agent/ui/MadeHere";
import { useWorkLive } from "@/modules/agent/ui/useWorkLive";

export const STILL = 36;

export function MadeStill({ workId }: { workId: string }) {
  const { w } = useWorkLive(workId);
  if (!w || w.state !== "done") return null;
  return <span data-made-still className="absolute right-2.5 top-[30px] pointer-events-none"><Thumb w={w} size={STILL} /></span>;
}
