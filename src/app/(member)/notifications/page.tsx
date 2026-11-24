import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { inbox, countsOf } from "@/modules/notifications/queries";
import { CATEGORIES } from "@/modules/notifications/schema";
import { NoticeList, CATEGORY_HUE } from "@/modules/notifications/ui/NoticeList";
import { PRoom, Chip } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { readAllAction } from "@/app/_actions/notifications";
import { stateWord } from "@/ui/labels";
import { readParams } from "@/core/params";

export const metadata = { title: "Notifications" };

export default async function Notifications({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/notifications");
  const category = (CATEGORIES as readonly string[]).includes(sp.c ?? "") ? sp.c : undefined;
  const [rows, counts] = await Promise.all([inbox(actor.personId, { category }), countsOf(actor.personId)]);
  const unread = counts.reduce((a, c) => a + c.unread, 0);
  const total = counts.reduce((a, c) => a + c.n, 0);
  // eslint-disable-next-line react-hooks/purity -- Today and Yesterday are read off the moment the page was rendered
  const now = Date.now();
  return (
    <div className="grid gap-6 pt-2 max-w-[920px]">
      <PRoom className="grid gap-5">
        <div className="flex items-end justify-between gap-5 flex-wrap">
          <div className="grid gap-2 min-w-0">
            <h1 className="font-display font-[800] text-[32px] md:text-[44px] leading-[0.95] tracking-[-0.04em]">Notifications</h1>
            <p className="text-[14px] text-ink-2">{unread > 0 ? <><b className="inline-flex items-center rounded-full bg-brand text-ink px-2.5 py-0.5 font-display font-[800] text-[15px]">{unread}{counts.unreadCapped ? "+" : ""}</b> unread. Each one opens the thing it is about.</> : total > 0 ? "All read. Each one opens the thing it is about." : "Nothing has reached you yet."}</p>
          </div>
          {unread > 0 && <ActForm action={readAllAction} submit="Mark all read" tone="brand" follow={false} className="[&>div]:mt-0"><span /></ActForm>}
        </div>
        {counts.length > 1 && (
          <nav aria-label="Category" className="flex gap-2 flex-wrap">
            <Chip href="/notifications" active={!category} slide="notice-cat" count={total}>Everything</Chip>
            {CATEGORIES.filter((c) => counts.some((x) => x.category === c)).map((c) => {
              const x = counts.find((k) => k.category === c)!;
              // every chip counts the same thing as "Everything", all of them; unread is a dot, not a different number (26 V-29)
              return <Chip key={c} href={`/notifications?c=${c}`} active={category === c} slide="notice-cat" hue={CATEGORY_HUE[c]} count={x.n}>{stateWord("category", c)}{x.unread > 0 && <><span aria-hidden className="dot-pulse relative inline-block w-[3px] h-[11px] rounded-[2px] shrink-0 bg-brand" /><span className="sr-only">, {x.unread} unread</span></>}</Chip>;
            })}
          </nav>
        )}
      </PRoom>
      {rows.length === 0
        ? <EmptyState wide title={category ? `Nothing in ${stateWord("category", category)}` : "No notifications"} what={category ? "Nothing in this category yet." : "When somebody accepts your job, writes to you, or your account changes, it shows here and goes to your email the way you set in Settings."} next={category ? { label: "See everything", href: "/notifications", scroll: false } : { label: "Notification settings", href: "/settings#notifications" }} />
        : <NoticeList rows={rows} tz={actor.settings} now={now} />}
    </div>
  );
}
