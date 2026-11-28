"use client";
// The green arrows undo this company's quote in one press (WirePost), and answer the press at once (user 2026-11-27: "unquoting needs
// animation as well"): they turn back to grey, spinning back the half turn a quote gives them, and the count rolls down while the act runs;
// the server's answer then agrees (the row is drawn afresh as unquoted), and a refusal puts the green back.
import { useState } from "react";
import { ActForm, type FormAction } from "@/ui/ActForm";

type Gate = { ok: true } | { ok: false; why: string };

export function Unquote({ quoteId, count, gate, action, icon }: { quoteId: string; count: number; gate: Gate; action: FormAction; icon: React.ReactNode }) {
  const [press, setPress] = useState(0); // a press's own key, so its spin plays from its start
  const on = press === 0;
  const n = on ? count : Math.max(0, count - 1);
  const pressed = (e: React.MouseEvent) => {
    const b = (e.target as HTMLElement).closest("button");
    // a press the form will not send (one already on its way, or a refused gate) changes nothing
    if (!b || b.type !== "submit" || b.getAttribute("aria-busy") === "true" || b.getAttribute("aria-disabled") === "true") return;
    setPress((k) => k + 1);
  };
  return (
    <span className="wq-wrap" data-quote={on ? undefined : "undo"} onClickCapture={pressed}>
      <ActForm gate={gate} action={action} submit={`Undo quote${count ? ` · ${count}` : ""}`} tone="quiet" follow={false} silent className={`wl${on ? " wl-on" : ""} wq`}
        label={<><span key={`i${press}`} className="wa-i">{icon}</span>{n > 0 && <span key={`n${press}`} className="wa-n">{n}</span>}</>}
        onDone={(o) => { if (!o.ok) setPress(0); }}>
        <input type="hidden" name="postId" value={quoteId} />
      </ActForm>
    </span>
  );
}
