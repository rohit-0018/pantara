import type { BoardData } from "@/core/agent/turns";
import { eyebrow } from "../BrickParts";

export function BoardHeader({ board }: { board: Pick<BoardData, "objective" | "state" | "posted" | "total"> }) {
  return (
    <header className="grid gap-1.5 mb-1">
      <span className={eyebrow}>The plan · {board.state === "posted" ? "posted" : board.posted ? `${board.posted} of ${board.total} posted` : "not posted"}</span>
      <h2 title={board.objective} className="font-display font-[750] tracking-[-0.025em] text-[20px] leading-[1.15] break-words line-clamp-2">{board.objective}</h2>
    </header>
  );
}
