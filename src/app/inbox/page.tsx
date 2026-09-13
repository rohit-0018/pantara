import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import { Label, H, Panel, Chip, Btn, Refusal } from "@/components/prim";
import { SpringNum } from "@/components/draw";
import { InboxView, type ThreadLite, type RequestLite } from "@/components/InboxView";
import { THREADS, REQUESTS } from "@/lib/content";
import { ME, VENTURES, SOCIETIES, BRICKS } from "@/lib/seed";
import { SURFACE_HUE } from "@/lib/palette";
import { ago } from "@/lib/fmt";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

export default async function Inbox({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const openOn = (Array.isArray(sp.open) ? sp.open[0] : sp.open) as "requests" | "unread" | "derived" | undefined;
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
        <Doorway
          eyebrow="The Inbox"
          icon="inbox"
          hue={hue}
          job="What needs an answer"
          fact="A room's members are whoever holds the work. Computed when you open it, never stored."
          state={[
            { figure: String(unread), label: "unread" },
            { figure: String(requests.length), label: "waiting for an answer" },
            { figure: String(derived), label: "rooms that built themselves" },
          ]}
          ways={[
            { href: "/inbox?open=requests", name: "Asks to answer", icon: "request", figure: String(requests.length), label: "open requests", accent: "var(--color-brand)" },
            { href: "/inbox?open=unread", name: "Rooms with unread", icon: "inbox", figure: String(unread), label: "since you last read" },
            { href: "/inbox?open=derived", name: "Built themselves", icon: "spark", figure: String(derived), label: "from who holds the work" },
          ]}
        />

        <InboxView threads={threads} requests={requests} me={ME} open={openOn} />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>Who may reach you</Label>
              <Refusal label="Not built">
                Your contact rules sit on your record and your card. The messaging layer does not read them yet.
              </Refusal>
            </div>
          </Panel>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>The contract room</Label>
              <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                On acceptance a room opens with the job, the thread, the document and the Clerk. It opens on the specification.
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
