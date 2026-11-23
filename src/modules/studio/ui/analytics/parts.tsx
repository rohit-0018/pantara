"use client";
// A way on from a card: a link, or words sent to the project's own conversation in the Studio, the same hand-off the project page's
// Ask the Studio box makes.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { ASK_KEY } from "@/modules/projects/ui/AskStudio";
import type { Move } from "./types";
import { QUIET } from "./marks";

/** Words for the Studio: kept for the project's conversation, which sends them once as the member's own message (StudioChat). */
export function useAsk(projectId: string) {
  const router = useRouter();
  return (text: string) => {
    try { sessionStorage.setItem(ASK_KEY, JSON.stringify({ projectId, text })); } catch { /* a private window: the Studio opens on the project with an empty box */ }
    router.push(`/studio?project=${projectId}`);
  };
}

export function MoveLink({ move, projectId, className = QUIET }: { move: Move; projectId: string; className?: string }) {
  const ask = useAsk(projectId);
  const body = <>{move.label}<Icon name="arrow" size={13} className="transition-transform duration-200 group-hover/move:translate-x-0.5 motion-reduce:transition-none" /></>;
  return "href" in move
    ? <Link href={move.href} className={`group/move ${className}`}>{body}</Link>
    : <button type="button" onClick={() => ask(move.ask)} className={`group/move ${className}`}>{body}</button>;
}
