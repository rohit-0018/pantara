import { OG_IMAGES } from "@/core/og";
import type { Metadata } from "next";
import { DEFAULT_FMT } from "@/core/when";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { societyBySlug } from "@/modules/societies/queries";
import { societyRoom } from "@/modules/societies/society-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { RoomHero } from "@/modules/societies/ui/RoomHero";
import { Talk } from "@/modules/societies/ui/Talk";
import { Roster } from "@/modules/societies/ui/Roster";
import { Applications, Running, Vote } from "@/modules/societies/ui/Running";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!/^[a-z0-9-]{3,40}$/i.test(slug)) return { title: "Society" };
  const s = await societyBySlug(slug.toLowerCase(), await viewer());
  return s ? { title: s.name, description: s.door_description, openGraph: { images: OG_IMAGES, title: s.name, description: s.door_description } } : { title: "Society" };
}
// One society (2026-12-07, the owner: "do this page as well same way"), laid out as the record and the Money overview are: its head card
// (who it is, what it is for, who can join and where the reader stands, RoomHero), then two columns: the conversation and the jobs for
// members in the wide one; beside them the vote and the applications when there are any, the members, and for its runners who can join
// and the invitation. Under 1024 one column, the head first.
export default async function Society({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{3,40}$/i.test(slug)) notFound();
  const actor = await viewer();
  const s = await societyRoom(slug.toLowerCase(), actor);
  if (!s) notFound();
  const fields = await fieldCatalogue();
  const tz = actor?.settings ?? DEFAULT_FMT;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-7 pt-2 min-w-0">
      <div className="arrive min-w-0"><RoomHero s={s} gate={canAct} /></div>
      <div className="arrive grid gap-7 lg:grid-cols-[minmax(0,1fr)_360px] items-start min-w-0" style={{ "--delay": "60ms" } as React.CSSProperties}>
        <Talk s={s} gate={canAct} tz={tz} />
        <aside aria-label="Members and running" className="grid gap-4 content-start min-w-0">
          {s.me && s.votes && s.queue.length > 0 && <Vote s={s} gate={canAct} />}
          {s.runner && <Applications s={s} gate={canAct} tz={tz} />}
          <Roster s={s} gate={canAct} me={actor?.companyId} tz={tz} />
          {s.runner && <Running s={s} gate={canAct} fields={fields} />}
        </aside>
      </div>
    </div>
  );
}
