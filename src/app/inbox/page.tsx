import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal } from "@/components/prim";
import { SpringNum } from "@/components/draw";
import { InboxView, type ThreadLite, type RequestLite } from "@/components/InboxView";
import { THREADS, REQUESTS } from "@/lib/content";
import { ME, VENTURES, SOCIETIES, BRICKS } from "@/lib/seed";
import { SURFACE_HUE } from "@/lib/palette";
import { ago } from "@/lib/fmt";

export const dynamic = "force-dynamic";

export default function Inbox() {
  const hue = SURFACE_HUE.inbox;

  const threads: ThreadLite[] = THREADS
    .filter((t) => t.members.includes(ME) || t.kind === "society")
    .map((t) => {
      const last = t.messages[t.messages.length - 1];
      return {
        id: t.id, kind: t.kind, title: t.title, members: t.members,
        unread: !!last && (t.readUpTo[ME] ?? 0) < last.at,
        lastAt: last?.at ?? 0, agoLabel: last ? ago(last.at) : "", preview: last?.body.slice(0, 90) ?? "",
        society: t.society, venture: t.venture,
        messages: t.messages.map((m) => ({ id: m.id, author: m.author, body: m.body, at: m.at, brick: m.brick, analyst: m.analyst, tombstone: m.tombstone })),
      };
    })
    .sort((a, z) => z.lastAt - a.lastAt);

  const requests: RequestLite[] = REQUESTS.filter((r) => r.state === "open")
    .map((r) => ({ id: r.id, kind: r.kind, from: r.from, subject: r.subject, body: r.body, brick: r.brick, society: r.society }));

  const unread = threads.filter((t) => t.unread).length;
  const derived = threads.filter((t) => t.kind === "venture").length;

  return (
    <Shell title="The Inbox" sub={`${unread} unread`} hue={hue} wide>
      <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>
        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 12, maxWidth: 560 }}>
              <h1 className="display" style={{ fontSize: "clamp(30px, 4.6vw, 56px)" }}>Nobody sets these rooms up</h1>
              <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                A room's members are whoever holds the jobs cut from one piece of work — computed when you open it,
                never stored as a list. What you agree in a thread becomes a priced job, a booked call or a signed
                contract without leaving it.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 26 }}>
              <Fig v={unread} l="unread" hue={hue.solid} />
              <Fig v={requests.length} l="waiting for an answer" hue="var(--color-brand)" />
              <Fig v={derived} l="rooms that built themselves" hue={hue.solid} />
            </div>
          </div>
        </Room>

        <InboxView threads={threads} requests={requests} me={ME} />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>Who may reach you</Label>
              <Refusal label="Not built">
                Consent over reach — who may message you, on what terms and at what price — is a set of member-held
                settings the product does not yet carry. Your contact rules exist on your record and on your personal
                card; the messaging layer does not read them yet.
              </Refusal>
            </div>
          </Panel>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>The contract room</Label>
              <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                Once both sides accept, a room opens holding the job, its thread, the document and the Clerk. It opens
                on the specification rather than on the thread, because the specification is what the argument will be about.
              </span>
              <Btn size="sm" href="/clerk">Open the Clerk</Btn>
            </div>
          </Panel>
        </div>
      </div>
    </Shell>
  );
}

function Fig({ v, l, hue }: { v: number; l: string; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 12, color: "var(--room-ink-2)", maxWidth: "14ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
