// Settings, "Who gets your jobs" (Checklist 49-50): the company's switches for where a new job is offered first, and the fields each person
// on the team works in. Steps 4 and 5 are on by default; a job waits 48 hours at each and moves on by itself unless that is switched off.
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { setRoutingAction, setWorksInAction } from "@/app/_actions/jobs";
import { ROUTE_WAIT_HOURS } from "../route";

type Routing = { teamFirst: boolean; knownFirst: boolean; movesOn: boolean; team: { personId: string; name: string; role: string; worksIn: string[] }[] };
const BOX = "flex items-start gap-3 rounded-[14px] border border-line bg-surface px-4 py-3 text-[14px] leading-snug cursor-pointer";

export function RoutingRoom({ r, fields, gate, solo }: { r: Routing; fields: { id: string; name: string }[]; gate: { ok: true } | { ok: false; why: string }; solo?: boolean }) {
  return (
    <section id="routing" className="rounded-[22px] bg-surface border border-line p-5 md:p-6 grid gap-6 min-w-0 scroll-mt-20">
      <div className="grid gap-1">
        <h2 className="text-[20px] md:text-[22px] font-[750] leading-[1.15] tracking-[-0.022em] text-ink">Who gets your jobs</h2>
        <p className="text-[13.5px] text-ink-2">Each new job is offered in this order: {solo ? "" : "your team, "}people you already know, the company you choose, then the whole Market. It waits {ROUTE_WAIT_HOURS} hours at each step.</p>
      </div>
      {!gate.ok ? <WhyNot why={gate.why} /> : (
        <ActForm action={setRoutingAction} submit="Save" tone="dark" keep fleeting className="grid gap-2.5">
          {!solo && <label className={BOX}><input type="checkbox" name="teamFirst" defaultChecked={r.teamFirst} className="mt-0.5" /><span><b className="font-semibold">Offer to my team first.</b> When someone on your team works in the job&apos;s field. Team work has no Pantara fee and does not count towards your own score.</span></label>}
          {solo && r.teamFirst && <input type="hidden" name="teamFirst" value="on" />}
          <label className={BOX}><input type="checkbox" name="knownFirst" defaultChecked={r.knownFirst} className="mt-0.5" /><span><b className="font-semibold">Offer to people I know first.</b> Companies you have worked with, brought in, added or vouched for, who work in that field. They see it privately before the Market does.</span></label>
          <label className={BOX}><input type="checkbox" name="movesOn" defaultChecked={r.movesOn} className="mt-0.5" /><span><b className="font-semibold">Move it on by itself.</b> If nobody takes it in {ROUTE_WAIT_HOURS} hours, it goes to the next step. Off, it comes back to your to-do list for you to decide.</span></label>
        </ActForm>
      )}
      {!solo && (
        <div className="grid gap-3">
          <h3 className="text-[15px] font-[650] text-ink">The fields each person works in</h3>
          <p className="text-[13px] text-ink-2 -mt-2">A job in one of these fields is offered to them first. A field that needs a licence is offered to your team only once your company&apos;s licence has been checked.</p>
          <ul className="grid gap-3">
            {r.team.map((t) => (
              <li key={t.personId} className="rounded-[14px] border border-line p-3.5 grid gap-2">
                <p className="text-[14px] font-semibold text-ink">{t.name} <span className="font-normal text-ink-3">· {t.role}</span></p>
                {gate.ok ? (
                  <ActForm action={setWorksInAction} submit="Save fields" tone="line" keep fleeting className="grid gap-2">
                    <input type="hidden" name="personId" value={t.personId} />
                    <div className="flex flex-wrap gap-1.5">
                      {fields.filter((f) => f.id !== "CP").map((f) => (
                        <label key={f.id} className="tap-44 inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12.5px] cursor-pointer"><input type="checkbox" name="fields" value={f.id} defaultChecked={t.worksIn.includes(f.id)} />{f.name}</label>
                      ))}
                    </div>
                  </ActForm>
                ) : <p className="text-[13px] text-ink-2">{t.worksIn.length ? t.worksIn.map((id) => fields.find((f) => f.id === id)?.name ?? id).join(", ") : "No fields yet."}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
