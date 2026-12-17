// One person's Pantara Life card (Checklist 79, 83, design/58): the lines they let this member read, the identity check, trust score and
// badges their work card shows, and a link to the work card for proof. Opening it writes nothing and tells them nothing; asking for an
// introduction is the one way to reach them from here.
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { viewer } from "@/core/session";
import { lifeCardFor } from "@/modules/accounts/life-queries";
import { TheirCard } from "@/modules/accounts/ui/life/Life";

type P = { params: Promise<{ id: string }> };
const ID = /^[0-9a-f-]{36}$/i;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const actor = await viewer();
  const life = actor && ID.test(id) ? await lifeCardFor(id, actor) : null;
  return { title: life ? `${life.name} · Pantara Life` : "Pantara Life", robots: { index: false } };
}

export default async function LifeCard({ params }: P) {
  const { id } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/life/${id}`);
  if (!ID.test(id)) notFound();
  const life = await lifeCardFor(id, actor);
  // no posted card, or nothing on it is for this member: said plainly, never which
  if (!life) return <div className="grid gap-3 pt-2 max-w-[640px]"><h1 className="text-[24px] font-[750] tracking-[-0.03em] text-ink">Pantara Life</h1><p className="text-[14px] text-ink-2">There is no Pantara Life card here for you to read. They may not have posted one yet.</p><Link href="/life" className="justify-self-start text-[13.5px] font-semibold underline underline-offset-2">Back to Pantara Life</Link></div>;
  return <div className="grid gap-5 pt-2"><TheirCard life={life} /></div>;
}
