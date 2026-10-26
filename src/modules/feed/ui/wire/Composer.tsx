// The composer at the head of the feed, in the prototype's one line: say something, and Post. A field, a topic or one of your open
// jobs for others to offer on fold under "Add a field, topic or job", so the line stays a line.
import { ActForm } from "@/ui/ActForm";
import { Field, Select, Input } from "@/ui/prim";
import { postAction } from "@/app/_actions/feed";
import { Monogram } from "./WirePost";
import { pastDeadline } from "@/modules/jobs/reach";

type Gate = { ok: true } | { ok: false; why: string };

export function Composer({ me, fields, jobs, gate }: { me: string; fields: { id: string; name: string }[]; jobs: { id: string; code: string; title: string; state: string; visibility: string; direct?: boolean; deadline?: Date | null }[]; gate: Gate }) {
  // the jobs feed.post accepts: own, open and not past its deadline (nobody can take it then), public and not offered to one company
  const open = jobs.filter((j) => j.state === "open" && !pastDeadline(j.deadline) && j.visibility === "public" && !j.direct);
  return (
    <div className="grid grid-cols-[38px_minmax(0,1fr)] gap-3 px-4 md:px-6 py-5 border-b border-line-2">
      <Monogram name={me} hue={{ room: "var(--color-held-room)", deep: "var(--color-held-deep)" }} />
      <ActForm gate={gate} action={postAction} submit="Post" tone="brand" className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-2 items-start min-w-0 [&>div]:mt-0 [&>div]:col-start-2 [&>div]:row-start-1 [&>div]:max-w-[240px] [&>div]:items-start max-sm:[&>div]:col-span-2 max-sm:[&>div]:col-start-1 max-sm:[&>div]:row-start-2 max-sm:[&>div]:max-w-none">
        <label className="col-start-1 row-start-1 min-w-0">
          <span className="sr-only">Say something</span>
          <textarea name="body" rows={1} required maxLength={2000} placeholder="Say something, or ask for something"
            className="w-full min-h-11 h-[68px] sm:h-11 max-h-48 rounded-[22px] bg-sunk px-4 py-2.5 text-[14.5px] text-ink placeholder:text-ink-3 outline-none focus:ring-2 focus:ring-brand resize-y" />
        </label>
        <details className="col-span-2 [&>summary::-webkit-details-marker]:hidden">
          <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-2 hover:text-ink">+ Add a field, topic or job</summary>
          <div className="grid sm:grid-cols-3 gap-2 mt-2">
            <Field label="Field"><Select name="fieldId" defaultValue=""><option value="">None</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
            <Field label="Topic"><Input name="topic" placeholder="e.g. indexers" pattern="[a-z0-9\-]{2,40}" /* escaped for the v flag (25 T-5) */ /></Field>
            <Field label="One of your open, public jobs"><Select name="jobId" defaultValue=""><option value="">None</option>{open.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}</Select></Field>
          </div>
        </details>
      </ActForm>
    </div>
  );
}
