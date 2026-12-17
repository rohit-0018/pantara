// Share a result by a link back to Pantara (Checklist Part 5 item 74): private until the owner presses Share; once shared, the link and
// Stop sharing. Only an owner shares; anyone else reads why not. Server component; the buttons are ActForms.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { shareAction } from "@/app/_actions/outcomes";
import type { ShareKind } from "../share-queries";

type Gate = { ok: true } | { ok: false; why: string };

export function ShareResult({ kind, subject, shareId, gate, what }: { kind: ShareKind; subject: string; shareId: string | null; gate: Gate; /** what is shared, in the button's words */ what: string }) {
  if (!gate.ok) return <p className="text-[12.5px] text-ink-3">{shareId ? <>Shared at <Link href={`/shared/${shareId}`} className="underline underline-offset-2">its link</Link>. </> : `${what} is private. `}{gate.why}</p>;
  return (
    <div className="flex items-center gap-3 flex-wrap text-[13px]" data-share={kind}>
      {shareId ? (
        <>
          <span className="text-ink-2">Shared: anyone with <Link href={`/shared/${shareId}`} className="underline underline-offset-2 font-semibold">the link</Link> sees {what.toLowerCase()}, with a link back to Pantara.</span>
          <ActForm action={shareAction} submit="Stop sharing" tone="line" follow={false} className="[&>div]:mt-0" confirm="Stop sharing? The link stops working at once.">
            <input type="hidden" name="kind" value={kind} /><input type="hidden" name="subject" value={subject} /><input type="hidden" name="stop" value="yes" />
          </ActForm>
        </>
      ) : (
        <>
          <span className="text-ink-3">{what} is private.</span>
          <ActForm action={shareAction} submit={`Share ${what.toLowerCase()}`} tone="line" follow={false} className="[&>div]:mt-0">
            <input type="hidden" name="kind" value={kind} /><input type="hidden" name="subject" value={subject} />
          </ActForm>
        </>
      )}
    </div>
  );
}
