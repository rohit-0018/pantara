// What happens at 80% of the month's credits (Checklist 43.3, design/49), under Credits on Plans: the owner allows an automatic top-up up to
// a monthly cap, or lets background AI work pause until next month. Credits cannot be bought in the app yet, so the page says that a top-up
// is asked for on the to-do list, never that it was paid. A manager or viewer reads the setting; only an owner changes it.
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { setAutoTopUpAction } from "@/app/_actions/premium";
import type { topUpOf } from "../queries";

const n = (v: number) => v.toLocaleString("en-GB");
const firstOf = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

export function AutoTopUp({ t, canSet }: { t: Awaited<ReturnType<typeof topUpOf>>; canSet: { ok: true } | { ok: false; why: string } }) {
  if (t.allowance <= 0) return null; // no monthly credits: no switches to keep running
  const now = t.paused ? `Background AI work is paused until ${firstOf(t.resumes)} or a top-up. Anything you ask for yourself still runs.`
    : t.requested !== null ? `A top-up of ${n(t.requested)} credits is on your to-do list. Credits cannot be bought in the app yet, so nothing was charged.`
    : t.over ? `${Math.round(t.share * 100)}% of this month's credits are used.` : null;
  return (
    <section id="top-up" aria-labelledby="top-up-h" className="rounded-[28px] bg-surface p-6 grid gap-3 scroll-mt-6 min-w-0">
      <h2 id="top-up-h" className="text-[13px] font-semibold text-ink-3">When credits run low</h2>
      <p className="text-[13.5px] text-ink-2 max-w-[62ch]">Your switches (weekly checks, briefs, repeating plans) use this month&rsquo;s credits. At 80% you are told once. Then{" "}
        {t.on ? <>a top-up of up to <b className="text-ink">{n(t.cap)}</b> credits a month is asked for, and your switches keep running.</> : <>background AI work pauses until next month. Nothing stops halfway.</>}</p>
      {now && <p role="status" className="text-[13px] font-semibold text-ink">{now}</p>}
      {canSet.ok ? (
        <ActForm action={setAutoTopUpAction} submit={t.on ? "Save" : "Allow automatic top-up"} tone="line" follow={false} className="flex flex-wrap items-end gap-2 [&>div]:mt-0">
          <input type="hidden" name="on" value="1" />
          <label className="grid gap-1 text-[12.5px] text-ink-2">Most credits a month
            <input name="cap" type="number" min={1} max={100000} step={1} defaultValue={t.cap || 500} className="h-9 w-32 rounded-[10px] border border-line bg-paper px-3 text-[13px] text-ink tabular-nums" />
          </label>
        </ActForm>
      ) : <WhyNot why={canSet.why} />}
      {canSet.ok && t.on && (
        <ActForm action={setAutoTopUpAction} submit="Pause instead" tone="quiet" follow={false} className="[&>div]:mt-0"><input type="hidden" name="on" value="0" /></ActForm>
      )}
    </section>
  );
}
