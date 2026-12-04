"use client";
// Follow on another company's record (client call 2026-11-26, 36:56: "There should be a follow button and obviously the animation when you
// follow someone"). The brand sweeps in under the pointer and the plus turns; a press gives under the finger, turns to Following at once
// with its tick, and the count moves with it. A follow is a Wire topic (feed.follow, `company:<id>`): their posts show in the Wire's
// Following. A refusal puts the button back and says why.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { followAction, unfollowAction } from "@/app/_actions/feed";
import { OP_FIELD, AS_FIELD } from "@/core/op-field";
import { useFormCompany } from "@/ui/FormCompany";
import type { Outcome } from "@/core/act";
import "./peek.css";

type Gate = { ok: true } | { ok: false; why: string };

export function FollowButton({ name, companyId, on, followers, gate, count: said = true }: { name: string; companyId: string; /** as the server read it */ on: boolean; followers: number; gate: Gate;
  /** false: the count is said by the record's stats row, not beside the button (2026-12-04) */ count?: boolean }) {
  const as = useFormCompany();
  const router = useRouter();
  const [want, setWant] = useState<boolean | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [read, setRead] = useState(on);
  const [, start] = useTransition();
  if (read !== on) { setRead(on); setWant(null); } // the refreshed page has answered
  const shown = want ?? on;
  const count = followers + (shown === on ? 0 : shown ? 1 : -1);
  const press = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!gate.ok) { setErr(gate.why); return; }
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) e.currentTarget.animate?.([{ transform: "scale(1)" }, { transform: "scale(.94)" }, { transform: "scale(1)" }], { duration: 220, easing: "cubic-bezier(.2,.8,.2,1)" });
    const next = !shown; setWant(next); setErr(null);
    start(async () => {
      const d = new FormData(); d.set("topic", `company:${companyId}`); d.set(OP_FIELD, crypto.randomUUID()); d.set(AS_FIELD, as);
      const o = (await (next ? followAction : unfollowAction)(null, d).catch(() => ({ ok: false, says: "That did not go through. Try again." }))) as Outcome;
      if (!o.ok) { setWant(null); setErr(o.says); } else router.refresh();
    });
  };
  return (
    <span className="inline-flex items-center gap-2.5">
      <button type="button" onClick={press} aria-pressed={shown} aria-label={shown ? `Following ${name}. Press to unfollow` : `Follow ${name}`} className={`rec-follow${shown ? " is-on" : ""}`}>
        {shown
          ? <svg aria-hidden className="rec-follow-tick" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5L20 7" /></svg>
          : <svg aria-hidden className="rec-follow-plus" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>}
        {shown ? "Following" : "Follow"}
      </button>
      {said && <span className="text-[12.5px] text-ink-3 tabular-nums">{count} follower{count === 1 ? "" : "s"}</span>}
      {err && <span role="alert" className="rec-soon text-[12.5px] font-semibold text-disputed-deep">{err}</span>}
    </span>
  );
}
