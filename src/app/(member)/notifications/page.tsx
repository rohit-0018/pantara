import { fmtDateTime } from "@/core/when";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { inbox } from "@/modules/notifications/queries";
import { Room, Display, Lead, Card, Pill } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { readAction, readAllAction } from "@/app/_actions/notifications";
import { stateWord } from "@/ui/labels";

export const metadata = { title: "Notifications" };

export default async function Notifications() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/notifications");
  const rows = await inbox(actor.personId);
  const unread = rows.filter((r) => !r.read_at).length;
  return (
    <Room>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div><Display>Notifications</Display><Lead className="mt-2">Everything that needs you, newest first. Each one opens the thing it is about.</Lead></div>
        {unread > 0 && <ActForm action={readAllAction} submit="Mark all read" tone="quiet" follow={false}><span /></ActForm>}
      </div>
      {rows.length === 0 ? <div className="mt-6"><EmptyState title="Nothing yet" what="When somebody accepts your job, writes to you, or your account changes, it shows here and goes to your email the way you set in Settings." next={{ label: "Notification settings", href: "/settings#notifications" }} /></div> : (
        <div className="grid gap-2 mt-5">
          {rows.map((n) => (
            <Card key={n.id} tone={n.read_at ? "paper" : "sunk"} className="py-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="text-[13.5px] min-w-0">
                <div className={n.read_at ? "" : "font-semibold"}>{n.title} <Pill className="ml-1">{stateWord("category", n.category)}</Pill></div>
                {n.body && <div className="text-ink-2 mt-0.5">{n.body}</div>}
                <div className="text-ink-3 text-[12px] mt-0.5">{fmtDateTime(n.created_at, actor.settings)}</div>
              </div>
              {n.read_at ? <Link href={n.href} className="underline text-[13px]">Open</Link> : <ActForm action={readAction} submit="Open" tone="line"><input type="hidden" name="id" value={n.id} /></ActForm>}
            </Card>
          ))}
        </div>
      )}
    </Room>
  );
}
