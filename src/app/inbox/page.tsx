import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Icon } from "@/components/icons";
import { Label, H, Panel, Chip, Btn, Refusal } from "@/components/prim";
import { SpringNum } from "@/components/draw";
import { Outside } from "@/components/Outside";
import { services, outsideMessages, dailyBrief, contactsOnPantara } from "@/lib/outside";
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
        {/* D3 · the conversation is the subject, so it is what you land on. This
            surface does NOT get the full-height doorway the others do: a place
            you come to answer something should open on the thing to answer, not
            on a statement about itself. One compact line carries the purpose and
            the counts, and the rooms start immediately under it. */}
        <div style={{
          display: "flex", alignItems: "flex-end", justifyContent: "space-between",
          gap: 20, flexWrap: "wrap", padding: "2px 2px 4px",
        }}>
          <div style={{ display: "grid", gap: 6 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
              <span style={{ width: 24, height: 24, borderRadius: 8, background: hue.solid, color: "#fff", display: "grid", placeItems: "center" }}>
                <Icon name="inbox" size={14} />
              </span>
              <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                The Inbox
              </span>
            </span>
            <h1 className="display" style={{ fontSize: "clamp(26px, 3.2vw, 40px)" }}>What needs an answer</h1>
          </div>
          <div style={{ display: "flex", gap: "clamp(18px, 3vw, 34px)", flexWrap: "wrap" }}>
            {[
              { v: String(requests.length), l: "waiting on you" },
              { v: String(unread), l: "unread" },
              { v: String(derived), l: "conversations that built themselves" },
            ].map((x) => (
              <span key={x.l} style={{ display: "grid", gap: 1 }}>
                <span className="fig" data-figure={x.v} style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.035em" }}>{x.v}</span>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{x.l}</span>
              </span>
            ))}
          </div>
        </div>

        <InboxView
          outside={<Outside services={services()} messages={outsideMessages()} brief={dailyBrief()} contacts={contactsOnPantara()} />} threads={threads} requests={requests} me={ME} open={openOn} />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>Who may reach you</Label>
              <Refusal label="Not built">
                Your contact rules sit on your record. The messaging layer does not read them yet.
              </Refusal>
            </div>
          </Panel>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>The contract room</Label>
              <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                On acceptance a room opens with the job, the thread, the document and the Clerk.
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
