// The trades this company kept (client call 2026-10-19, item 34): each says how many rows it holds, and can be removed.
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { H } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { deleteTemplateAction } from "@/app/_actions/studio";

export function OwnTrades({ trades, actor }: { trades: { label: string; title: string; rows: number }[]; actor: Actor }) {
  if (!trades.length) return null;
  const can = allowed(actor, "company.act", null);
  return (
    <section className="grid gap-3" aria-labelledby="own-trades">
      <H level={3} sub="Kept from plans you posted or chose to keep. The Studio offers them to your company alone.">
        <span id="own-trades">Your trades</span>
      </H>
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {trades.map((t) => (
          <li key={t.label} className="rounded-[16px] bg-surface p-4 grid gap-2 content-start">
            <b className="text-[14px] leading-[1.3]">{t.title}</b>
            <span className="text-[12.5px] text-ink-2">{t.rows} job{t.rows === 1 ? "" : "s"}</span>
            <ActForm gate={can} action={deleteTemplateAction} submit="Remove" tone="line" follow={false} confirm={`Remove "${t.title}"? Plans cut from it are kept.`} className="[&>div]:mt-0">
              <input type="hidden" name="label" value={t.label} />
            </ActForm>
          </li>
        ))}
      </ul>
    </section>
  );
}
