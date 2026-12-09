// Watches (design/42 C4; the client: "when I search for a lead, scavenge across platforms to find me mutuals on a continuous basis for the next
// 2 weeks"): each watch, the days it has left, and every way in it found; a company can be watched from here by name.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { ActForm } from "@/ui/ActForm";
import { watchesOf } from "@/modules/crm/queries";
import { unwatchAction } from "@/app/_actions/crm";
import { Head } from "@/modules/crm/ui/Head";
import { WatchCompany } from "@/modules/crm/ui/WatchCompany";
import { ago } from "@/modules/crm/ui/marks";

export const metadata = { title: "Watches" };

export default async function Watches() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/contacts/watches");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Contacts" />;
  const ws = await watchesOf(actor);
  const live = ws.filter((w) => w.live).length;
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      <Head here="watches" title="Watches" sub={live ? `${live} running · each looks every day for 14 days` : "Each watch looks every day for 14 days"} />
      <section className="crm-block !pb-4" aria-labelledby="crm-new-watch">
        <h2 id="crm-new-watch">Watch a company</h2>
        <WatchCompany />
        <p className="text-[13px] text-ink-3">To watch a person, open them in your contacts and press Watch for 14 days.</p>
      </section>
      {ws.length === 0 ? (
        <div className="crm-block py-10 text-center justify-items-center"><h2 className="!justify-center">No watches yet</h2>
          <p className="text-[14px] text-ink-2 max-w-[54ch] pb-3">Searching for a lead? Watch them: for two weeks Pantara looks every day for companies that worked with you and with them, teammates who already know them, and your contacts at their company.</p></div>
      ) : (
        <ul className="grid gap-4">
          {ws.map((w) => {
            const left = w.left;
            return (
              <li key={w.id} className="crm-block !pb-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="grid gap-1 min-w-0">
                    <b className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">
                      {w.contact_id ? <Link href={`/contacts/${w.contact_id}`} className="hover:underline">{w.label}</Link> : w.target_handle ? <Link href={`/record/${w.target_handle}`} className="hover:underline">{w.label}</Link> : w.label}
                    </b>
                    <span className="text-[13px] text-ink-3">{w.live ? `${left} ${left === 1 ? "day" : "days"} left` : w.stopped_at ? "Stopped" : "Finished"} · looked {w.runs} {w.runs === 1 ? "time" : "times"}{w.last_run_at ? `, last ${ago(w.last_run_at)}` : ""}</span>
                  </div>
                  {w.live && <ActForm action={unwatchAction} submit="Stop" tone="line" className="[&>div]:mt-0"><input type="hidden" name="watchId" value={w.id} /></ActForm>}
                </div>
                {w.live && <div aria-hidden className="h-1.5 rounded-full bg-sunk overflow-hidden"><div className="h-full bg-brand" style={{ width: `${Math.round(((14 - left) / 14) * 100)}%` }} /></div>}
                {w.finds.length === 0 ? <p className="text-[14px] text-ink-2">Nothing found yet{w.live ? "; it looks again tomorrow" : ""}.</p> : (
                  <ul className="crm-list">
                    {w.finds.map((f) => (
                      <li key={f.id} className="crm-row">
                        <span aria-hidden className="mt-1.5 size-2 rounded-full bg-brand shrink-0" />
                        <div className="grid gap-0.5 min-w-0">
                          {f.href ? <Link href={f.href} className="text-[14px] leading-[1.45] hover:underline">{f.line}</Link> : <p className="text-[14px] leading-[1.45]">{f.line}</p>}
                          <span className="text-[12.5px] text-ink-3">Found {ago(f.found_at)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
