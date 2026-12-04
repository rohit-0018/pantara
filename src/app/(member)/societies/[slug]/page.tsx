import { OG_IMAGES } from "@/core/og";
import { Floaters } from "@/ui/Floaters";
import type { Metadata } from "next";
import { DEFAULT_FMT } from "@/core/when";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { societyBySlug } from "@/modules/societies/queries";
import { societyRoom } from "@/modules/societies/society-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { RoomHero } from "@/modules/societies/ui/RoomHero";
import { DoorPanel } from "@/modules/societies/ui/DoorPanel";
import { Talk } from "@/modules/societies/ui/Talk";
import { Roster } from "@/modules/societies/ui/Roster";
import { Running, Vote } from "@/modules/societies/ui/Running";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!/^[a-z0-9-]{3,40}$/i.test(slug)) return { title: "Society" };
  const s = await societyBySlug(slug.toLowerCase(), await viewer());
  return s ? { title: s.name, description: s.door_description, openGraph: { images: OG_IMAGES, title: s.name, description: s.door_description } } : { title: "Society" };
}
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
    <div className="relative isolate grid gap-10 pt-2">
      <Floaters set="societies" />
      <RoomHero s={s} gate={canAct} />
      {actor?.companyId && !s.me && <DoorPanel s={s} gate={canAct} />}
      <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-8 items-start">
        <Talk s={s} gate={canAct} tz={tz} />
        <div className="grid gap-7 min-w-0">
          {s.runner && <Running s={s} gate={canAct} fields={fields} tz={tz} />}
          {s.me && s.votes && s.queue.length > 0 && <Vote s={s} gate={canAct} />}
          <Roster s={s} gate={canAct} me={actor?.companyId} tz={tz} />
        </div>
      </div>
    </div>
  );
}
