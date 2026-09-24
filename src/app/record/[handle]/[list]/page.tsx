import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { LayerBar, LayerHead } from "@/components/Layer";
import { Panel, Empty, Btn } from "@/components/prim";
import { FollowRow } from "@/components/Follow";
import { followersOf, followingOf, isFollowing, suggestions } from "@/lib/social";
import { MEMBER_BY_HANDLE, BRICKS } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrateStanding } from "@/lib/db/standing";
import { hydrate } from "@/lib/db/members";
import { standingOf } from "@/lib/standing";
import { SURFACE_HUE } from "@/lib/palette";
import { roomMeta } from "@/lib/surfaces";

/* ⛔ ROUND 20 · W1 · this room had no name — `lib/surfaces.ts` `roomMeta`. */
export async function generateMetadata({ params }: { params: Promise<{ handle: string; list: string }> }) {
  const { handle, list } = await params;
  return roomMeta(MEMBER_BY_HANDLE[decodeURIComponent(handle)]?.name, "record",
    list === "followers" ? "Who follows them" : "Who they follow");
}


export const dynamic = "force-dynamic";

const LISTS = [
  { id: "followers", name: "Followers", title: "Who follows them", fact: "Ordered by standing, because on a platform where the work is public that is what a follow is worth." },
  { id: "following", name: "Following", title: "Who they follow", fact: "Everyone they have finished confirmed work with, and whoever else they chose." },
] as const;

export function generateStaticParams() { return []; }

/* §M10 · a follower list is unbounded by nature and every row here carries an
   arrival animation. Forty-four were measured against a 59-member seed; at any
   real size this is a page that animates a thousand rows on load. The count is
   already printed above, so the cut is stated rather than silent. */
const LIST_CAP = 48;

export default async function RecordList({ params }: { params: Promise<{ handle: string; list: string }> }) {
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  /* ⛔ ROUND 28 · L3 · THE STANDING EVENTS A MEMBER CAUSED. *Step ⑤: without
     it an act writes a row and every figure on this page is unchanged.* */
  await hydrateStanding();
  const you = await youAre();

  const { handle, list } = await params;
  const meta = LISTS.find((l) => l.id === list);
  const m = MEMBER_BY_HANDLE[handle];
  if (!meta || !m) notFound();

  const hue = SURFACE_HUE.record;
  const rows = meta.id === "followers" ? followersOf(handle) : followingOf(handle);
  const alsoNew = meta.id === "followers" ? suggestions(you, 4) : [];

  return (
    <Shell title={m.name} sub={meta.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 22 }}>
        <LayerBar home={`/record/${handle}`} homeName={m.name} here={meta.name} hue={hue}
          siblings={LISTS.map((l) => ({
            href: `/record/${handle}/${l.id}`, name: l.name,
            count: (l.id === "followers" ? followersOf(handle) : followingOf(handle)).length,
            active: l.id === meta.id,
          }))} />

        {/* ⛔ ROUND 19 · S8 · the slot, filled — and the act is the SCREEN's,
            not the row's. `SCREENS.md` rule ②: on a list the screen's action
            is the screen's and the row's is quiet. Every row here carries a
            Follow; what the screen is for is the person whose list it is. */}
        <LayerHead title={meta.title} fact={meta.fact} hue={hue} icon="societies"
          actions={<Btn href={`/record/${handle}`} tone="brand">Back to their record</Btn>}
          figure={String(rows.length)}
          label={rows.length > LIST_CAP
            ? `${meta.id === "followers" ? "following them" : "they follow"} · showing ${LIST_CAP}`
            : meta.id === "followers" ? "following them" : "they follow"} />

        {rows.length === 0 ? (
          <Panel><Empty title={meta.id === "followers" ? "Nobody follows them yet" : "They follow nobody yet"} hue={hue}>
            Following is a stated interest and nothing more. It writes no standing, moves no board and
            appears on no record — only work both parties ticked does that.
          </Empty></Panel>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 12 }}>
            {rows.slice(0, LIST_CAP).map((h, i) => (
              <div key={h} className="arrive" style={{ ["--delay" as string]: `${Math.min(i * 18, 220)}ms` }}>
                <FollowRow handle={h} me={you} initial={isFollowing(you, h)}
                  name={MEMBER_BY_HANDLE[h]?.name ?? h}
                  bio={MEMBER_BY_HANDLE[h]?.bio ?? ""}
                  standing={standingOf(h)?.delivered ? String(standingOf(h)!.score) : "no record"}
                  confirmed={BRICKS.filter((b) => b.holder === h && ["verified", "settled"].includes(b.state)).length}
                  followers={followersOf(h).length} />
              </div>
            ))}
          </div>
        )}

        {alsoNew.length > 0 && (
          <section style={{ display: "grid", gap: 12 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".13em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
              Strongest records you do not follow
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 12 }}>
              {alsoNew.map((h) => (
                <FollowRow key={h} handle={h} me={you} initial={false}
                  name={MEMBER_BY_HANDLE[h]?.name ?? h}
                  bio={MEMBER_BY_HANDLE[h]?.bio ?? ""}
                  standing={standingOf(h)?.delivered ? String(standingOf(h)!.score) : "no record"}
                  confirmed={BRICKS.filter((b) => b.holder === h && ["verified", "settled"].includes(b.state)).length}
                  followers={followersOf(h).length} />
              ))}
            </div>
          </section>
        )}
      </div>
    </Shell>
  );
}
