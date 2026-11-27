"use client";
// The like under a post answers the press at once (user 2026-11-27: "better animations for like ... should be smooth"): the heart fills
// and pops with a ring and a few sparks and its count rolls up, or an unlike empties it and rolls the count down, while the act runs
// behind it; the server's answer then agrees, and a refusal puts the heart back as it was. The act is the same ActForm as before.
import { useState } from "react";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { likeFace } from "./heart";

type Gate = { ok: true } | { ok: false; why: string };

export function LikeAct({ postId, liked, count, gate, like, unlike }: { postId: string; liked: boolean; count: number; gate: Gate; like: FormAction; unlike: FormAction }) {
  // what the press shows until the server answers, tied to the answer it was pressed against: a new answer from the server replaces it
  const [opt, setOpt] = useState<{ base: string; on: boolean; n: number; k: number; dir: "up" | "down" } | null>(null);
  const base = `${liked}:${count}`;
  const live = opt?.base === base ? opt : null;
  const on = live ? live.on : liked;
  const n = live ? live.n : count;
  const press = (e: React.MouseEvent) => {
    const b = (e.target as HTMLElement).closest("button");
    // a press the form will not send (one already on its way, or a refused gate) changes nothing
    if (!b || b.type !== "submit" || b.getAttribute("aria-busy") === "true" || b.getAttribute("aria-disabled") === "true") return;
    setOpt((o) => ({ base, on: !on, n: Math.max(0, n + (on ? -1 : 1)), k: (o?.k ?? 0) + 1, dir: on ? "down" : "up" }));
  };
  return (
    <span className="wl-wrap" data-like={opt?.dir} onClickCapture={press}>
      <ActForm gate={gate} action={liked ? unlike : like} submit={on ? `Liked · ${n}` : n ? `Like · ${n}` : "Like"} label={likeFace(n, on, opt?.k ?? 0)}
        tone="quiet" follow={false} silent className={`wl${on ? " wl-on" : ""}`} onDone={(o) => { if (!o.ok) setOpt(null); }}>
        <input type="hidden" name="postId" value={postId} />
      </ActForm>
    </span>
  );
}
