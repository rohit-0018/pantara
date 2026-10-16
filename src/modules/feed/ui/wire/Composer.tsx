// The composer at the head of the feed: say something, ask for something, or attach one of your open jobs for others to offer on.
import { ActForm } from "@/ui/ActForm";
import { Field, Textarea, Select, Input } from "@/ui/prim";
import { postAction } from "@/app/_actions/feed";
import { Monogram } from "./WirePost";

type Gate = { ok: true } | { ok: false; why: string };

export function Composer({ me, fields, jobs, gate }: { me: string; fields: { id: string; name: string }[]; jobs: { id: string; code: string; title: string; state: string }[]; gate: Gate }) {
  const open = jobs.filter((j) => j.state === "open");
  return (
    <div className="grid grid-cols-[38px_minmax(0,1fr)] gap-3 px-4 md:px-6 py-5 border-b border-line-2">
      <Monogram name={me} hue={{ room: "var(--color-held-room)", deep: "var(--color-held-deep)" }} />
      <ActForm gate={gate} action={postAction} submit="Post" tone="brand" className="grid gap-3 min-w-0 [&>div]:mt-0">
        <Field label="Say something"><Textarea name="body" rows={2} required maxLength={2000} placeholder="Say something, ask for something, or offer to fill a job" className="min-h-[76px]" /></Field>
        <div className="grid sm:grid-cols-3 gap-2">
          <Field label="Field (optional)"><Select name="fieldId" defaultValue=""><option value="">None</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
          <Field label="Topic (optional)"><Input name="topic" placeholder="e.g. indexers" pattern="[a-z0-9-]{2,40}" /></Field>
          <Field label="Attach one of your open jobs"><Select name="jobId" defaultValue=""><option value="">None</option>{open.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}</Select></Field>
        </div>
      </ActForm>
    </div>
  );
}
