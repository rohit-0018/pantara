/* ─── ROUND 23 · G4 · THE ROOMS A MEMBER IS ACTUALLY IN ─────────────────────

   ⛔ **THE BRIEF'S OWN FINDING, AND IT IS THE ONE THAT MADE THIS ROW HARD:**
   *`content.ts:667` is `const parties = [ME, otherHandle]` and every room's
   read state is keyed `{ [ME]: … }`. **The 27 rooms are ONE member's rooms,
   generated once at module load** — so two signed-in members looking at the
   Inbox are looking at the SAME room, and "B sees what A sent" passes because
   they share a surface rather than because anything was addressed to anybody.*

   ⛔ **SO THE READ IS REBUILT FROM `room_members`, WHICH IS ALSO THE GUARD.**
   The rooms a member sees are the rooms they have a row in; the act that writes
   into one asks the same table. **A third member sees none of it because there
   is no row saying they should** — not because a filter forgot to include them.

   ⚑ **IT RETURNS THE RECORD'S OWN `Thread` SHAPE**, so `InboxView` and the
   twelve figures around it are untouched — the same move `D3` made for the
   Wire, one table over.                                                     */
import { sql } from "./pg";
import type { Thread, Message } from "../types";

type RoomRow = { label: string; kind: string; title: string; venture: string | null; society: string | null };
type MsgRow = { room: string; label: string; author: string; body: string; at: string | number;
                brick: string | null; block: string | null };

/** every room this member has a row in, newest message first, with its messages. */
export async function roomsFor(handle: string): Promise<Thread[]> {
  const rooms = await sql<RoomRow>(`
    select r.label, r.kind, r.title, v.label as venture, s.label as society
      from rooms r
      join room_members rm on rm.room_id = r.id
      join members m       on m.id = rm.member_id
 left join ventures v      on v.id = r.venture
 left join societies s     on s.id = r.society
     where m.label = $1`, [handle]);
  if (!rooms.length) return [];

  const labels = rooms.map((r) => r.label);
  const [msgs, mems] = await Promise.all([
    sql<MsgRow>(`
      select r.label as room, g.label, m.label as author, g.body, g.at,
             j.label as brick, p.label as block
        from messages g
        join rooms   r on r.id = g.room_id
        join members m on m.id = g.author
   left join jobs    j on j.id = g.brick
   left join projects p on p.id = g.block
       where r.label = any($1)
       order by g.at asc`, [labels]),
    sql<{ room: string; who: string }>(`
      select r.label as room, m.label as who
        from room_members rm
        join rooms r   on r.id = rm.room_id
        join members m on m.id = rm.member_id
       where r.label = any($1)`, [labels]),
  ]);

  return rooms.map((r) => {
    const messages: Message[] = msgs.filter((m) => m.room === r.label).map((m) => {
      const out: Record<string, unknown> = { id: m.label, author: m.author, body: m.body, at: Number(m.at) };
      if (m.brick) out.brick = m.brick;
      if (m.block) out.block = m.block;
      return out as unknown as Message;
    });
    const out: Record<string, unknown> = {
      id: r.label, kind: r.kind, title: r.title ?? r.label,
      members: mems.filter((m) => m.room === r.label).map((m) => m.who),
      messages,
      /* ⚑ READ STATE IS NOT A ROW YET, AND THE HONEST STAND-IN IS "UP TO NOW".
         *`readUpTo` in the record is keyed `{ [ME]: … }` — one member's, like
         everything else `D4` named.* **An inbox that called 148 seeded messages
         unread for a member who has just arrived would be a figure computed
         from nothing**, which is `E5`'s whole subject. So a room reads as read
         to the instant it was opened, and anything written after that is new.
         ⛔ *A real read mark is a row somebody writes, and it is not this
         round's: naming that is cheaper than a wrong number.* */
      readUpTo: { [handle]: Date.now() },
    };
    if (r.venture) out.venture = r.venture;
    if (r.society) out.society = r.society;
    return out as unknown as Thread;
  });
}
