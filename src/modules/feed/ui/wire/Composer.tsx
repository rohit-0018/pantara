// The composer at the head of the feed, as X's: your mark, the words in a borderless box, and under them the small buttons that add a
// field, a topic or one of your open jobs for others to offer on, with the round Post at the right, greyed until there are words.
import { ActForm } from "@/ui/ActForm";
import { postAction } from "@/app/_actions/feed";
import { Monogram } from "./WirePost";
import { ComposerTools } from "./ComposerTools";
import { pastDeadline } from "@/modules/jobs/reach";

type Gate = { ok: true } | { ok: false; why: string };

export function Composer({ me, fields, jobs, gate }: { me: string; fields: { id: string; name: string }[]; jobs: { id: string; code: string; title: string; state: string; visibility: string; direct?: boolean; deadline?: Date | null }[]; gate: Gate }) {
  // the jobs feed.post accepts: own, open and not past its deadline (nobody can take it then), public and not offered to one company
  const open = jobs.filter((j) => j.state === "open" && !pastDeadline(j.deadline) && j.visibility === "public" && !j.direct).map((j) => ({ id: j.id, title: j.title }));
  return (
    <div className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 px-4 pt-3 pb-2 border-b border-line">
      <Monogram name={me} size={40} hue={{ room: "var(--color-held-room)", deep: "var(--color-held-deep)" }} />
      <ActForm gate={gate} action={postAction} submit="Post" tone="brand"
        className="wire-compose grid grid-cols-[minmax(0,1fr)_auto] items-center min-w-0 [&>div:last-child]:col-start-2 [&>div:last-child]:row-start-3 [&>div:last-child]:mt-0 [&>div:last-child]:justify-end [&>div:last-child]:gap-2 [&>div:last-child]:max-w-[260px]">
        <label className="col-span-2 row-start-1 min-w-0">
          <span className="sr-only">Say something</span>
          <textarea name="body" rows={2} required maxLength={2000} placeholder="Say something, or ask for something"
            className="block w-full min-h-[52px] max-h-[50vh] bg-transparent py-2 text-[19px] leading-6 text-ink placeholder:text-ink-3 outline-none resize-none" />
        </label>
        <ComposerTools fields={fields} jobs={open} />
      </ActForm>
    </div>
  );
}
