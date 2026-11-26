"use client";
// Follow and Following on the Wire as one button that turns over (X's grammar): Follow is filled; pressed, it flips at once to an outlined
// Following with a tick that pops, before the server has answered, and holds there until the refreshed page agrees. Resting on Following
// says Unfollow. The acts and the form are the same feed.follow / feed.unfollow as before; a refusal puts the button back and says why.
import { useCallback, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { ActForm } from "@/ui/ActForm";
import { followAction, unfollowAction } from "@/app/_actions/feed";
import type { Outcome } from "@/core/act";
import "./wire-depth.css";

type Gate = { ok: true } | { ok: false; why: string };

/** Inside the form: the moment it is sent, the button turns over; once a send, not again while it runs. */
function Sent({ onSent }: { onSent: () => void }) {
  const { pending } = useFormStatus();
  const was = useRef(false);
  useEffect(() => { if (pending && !was.current) onSent(); was.current = pending; }, [pending, onSent]);
  return null;
}

const TICK = <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="wf-tick"><path d="m5 12 5 5L20 7" /></svg>;

export function FollowToggle({ on, topic, name, say, gate, room = false }: {
  /** followed now, as the server read it */ on: boolean; /** the topic_follows value: tag:indexers, field:DE */ topic: string;
  /** what is followed, as said aloud: "#indexers", "Design" */ name: string; /** drawn after each word where the row does not already say it (the masthead) */ say?: string; gate: Gate; /** on a dark room (the masthead): the filled face is persimmon */ room?: boolean;
}) {
  const [want, setWant] = useState<boolean | null>(null); // what the press asked for, until the server's page agrees or refuses
  const [fresh, setFresh] = useState(false); // just pressed: no Unfollow under the pointer that pressed it, and the tick pops
  const [read, setRead] = useState(on);
  if (read !== on) { setRead(on); setWant(null); } // the refreshed page has answered: it is the truth again
  const shown = want ?? on;
  const tail = say ? ` ${say}` : "";
  // the opposite of what shows: a second press before the page has caught up asks for the other act, and is drawn so
  const sent = useCallback(() => { setWant((w) => !(w ?? on)); setFresh(true); }, [on]);
  const done = useCallback((o: Outcome) => { if (!o.ok) setWant(null); }, []); // stable: ActForm reruns its effect when this changes
  return (
    <span className="inline-flex" onPointerLeave={() => setFresh(false)}>
      <ActForm gate={gate} action={shown ? unfollowAction : followAction} submit={shown ? `Following ${name}` : `Follow ${name}`} tone="quiet" follow={false} silent onDone={done}
        label={<span aria-hidden className="wf-face"><span className="wf-off">Follow{tail}</span><span className="wf-on">{TICK}Following{tail}</span><span className="wf-un">Unfollow{tail}</span></span>}
        className={`wire-follow${room ? " wire-follow-room" : ""}${shown ? " is-on" : ""}${fresh ? " is-fresh" : ""} [&>div]:mt-0 [&>div]:gap-2`}>
        <input type="hidden" name="topic" value={topic} />
        <Sent onSent={sent} />
      </ActForm>
    </span>
  );
}
