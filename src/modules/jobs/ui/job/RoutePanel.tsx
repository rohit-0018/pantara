// The job's route on its page (Checklist 49-51, 55): which step it took and why, the 48-hour wait and what happens after it, who it is
// offered to now, the licence its field needs, and for its owner the controls to change the route while nobody has it and to invite a
// supplier they already use. A team member takes team work and marks it done here.
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { Field, Input } from "@/ui/prim";
import { rerouteAction, takeForTeamAction, teamDoneAction, inviteSupplierAction } from "@/app/_actions/jobs";
import { ROUTE_WORDS, ROUTE_WAIT_HOURS, routeLine, type JobRoute } from "../../route";
import type { JobRouteView } from "../../route-queries";

type Gate = { ok: true } | { ok: false; why: string };
const licenceName = (kind: string) => (kind.length <= 4 ? kind.toUpperCase() : kind.replace(/-/g, " "));
const CHIP = "inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold";

/** The licence a field needs, said to everyone who reads the job: only a company whose licence has been checked is offered it or can take it. */
export function LicenceGate({ kind }: { kind: string | null }) {
  if (!kind) return null;
  return <p className="text-[13px] text-ink-2" data-licence={kind}>This field needs a checked {licenceName(kind)} licence. It is offered only to companies whose licence has been checked, and only they can take it.</p>;
}

export function RoutePanel({ r, gate, personId, when }: { r: JobRouteView; gate: Gate; personId: string | null; when: (d: Date) => string }) {
  const open = r.state === "open";
  const line = routeLine(r, when);
  const steps = [r.route, ...r.route_next].filter(Boolean) as JobRoute[];
  const mineToTake = r.owner && open && r.route === "team" && !r.team_person_id && r.team.some((t) => t.personId === personId);
  const mineToFinish = r.owner && open && !!r.team_person_id && r.team_person_id === personId;
  const teamDone = r.route === "team" && r.state === "confirmed";
  const canMove = r.owner && open && !r.team_person_id && r.route !== "contest" && r.route !== "capital" && !!r.route;
  return (
    <section id="route" className="grid gap-3 rounded-[18px] border border-line bg-surface p-4 md:p-5 min-w-0 scroll-mt-20" aria-labelledby="route-h">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 id="route-h" className="text-[15px] font-[650] text-ink">Where it is offered</h2>
        {steps.length > 0 && <ol className="flex flex-wrap gap-1.5" aria-label="Its route">{steps.map((s, i) => <li key={s} className={CHIP} style={{ background: i === 0 ? "var(--tint-brand)" : "var(--color-sunk)", color: "var(--color-ink)" }}>{i > 0 && <span aria-hidden className="mr-1 text-ink-3">then</span>}{ROUTE_WORDS[s]?.label ?? s}</li>)}</ol>}
      </div>
      {teamDone ? <p className="text-[14px] text-ink">Done by {r.team_person_name ?? "your team"}. Team work has no Pantara fee and does not count towards your own score.</p>
        : r.route ? <><p className="text-[14px] text-ink" data-route={r.route}>{line}</p>{r.owner && <p className="text-[13px] text-ink-2">{ROUTE_WORDS[r.route as JobRoute]?.says}</p>}</>
        : <p className="text-[14px] text-ink-2">Posted before jobs had a route: it is offered as it was posted.</p>}
      {!r.owner && open && <p className="text-[13px] text-ink-2">It is offered to you privately before anyone else. Accept it before it moves on.</p>}
      <LicenceGate kind={r.requires_licence_kind} />
      {r.owner && r.offered.length > 0 && open && <p className="text-[13px] text-ink-2">Offered now to {r.offered.map((o) => o.name).join(", ")}.</p>}
      {r.owner && r.route === "team" && open && !r.team_person_id && <p className="text-[13px] text-ink-2">{r.team.length ? `On your team for this field: ${r.team.map((t) => t.name).join(", ")}.` : "Nobody on your team works in this field now."}</p>}
      {r.owner && r.team_person_id && open && <p className="text-[13px] text-ink">{r.team_person_name ?? "Someone on your team"} is doing it.</p>}
      {mineToTake && <ActForm action={takeForTeamAction} submit="I'll do it for the team" tone="brand"><input type="hidden" name="jobId" value={r.id} /></ActForm>}
      {mineToFinish && <ActForm action={teamDoneAction} submit="Mark it done" tone="brand" confirm="Mark it done? It closes as team work: no fee, and nobody outside confirms it."><input type="hidden" name="jobId" value={r.id} /></ActForm>}
      {canMove && (gate.ok ? (
        <details className="grid gap-2" open={!!r.route_waiting_at}>
          <summary className="cursor-pointer text-[13.5px] font-semibold text-ink">{r.route_waiting_at ? "Decide where it goes now" : "Change where it is offered"}</summary>
          <ActForm action={rerouteAction} submit="Offer it there" tone="dark" className="grid gap-2.5 pt-2">
            <input type="hidden" name="jobId" value={r.id} />
            <fieldset className="grid gap-1.5">
              <legend className="sr-only">Offer it to</legend>
              {(["team", "known", "chosen", "market"] as const).map((s) => <label key={s} className="flex items-start gap-2 text-[13.5px]"><input type="radio" name="to" value={s} defaultChecked={s === (r.route_next[0] ?? "market")} className="mt-0.5" /><span><b className="font-semibold">{ROUTE_WORDS[s].label}</b> · {ROUTE_WORDS[s].says}</span></label>)}
            </fieldset>
            <Field label="The company, for Your choice" hint="Their handle, after the @ on their record."><Input name="company" placeholder="@handle" maxLength={80} autoComplete="off" /></Field>
            <input type="hidden" name="movesOnForm" value="1" />
            <label className="flex items-start gap-2 text-[13.5px]"><input type="checkbox" name="movesOn" defaultChecked={r.route_moves_on} className="mt-0.5" /><span>If nobody takes it in {ROUTE_WAIT_HOURS} hours, move it on by itself.</span></label>
          </ActForm>
        </details>
      ) : <WhyNot why={gate.why} />)}
      {r.owner && open && !r.team_person_id && r.route !== "contest" && r.route !== "capital" && gate.ok && (
        <div className="grid gap-2 border-t border-line pt-3">
          <p className="text-[13.5px] font-semibold text-ink">Already have a lawyer or designer you use? Invite them to do it here.</p>
          <p className="text-[13px] text-ink-2">They join with the link, take this job privately, get paid through Pantara and build a record.</p>
          <ActForm action={inviteSupplierAction} submit="Send the invitation" tone="line" className="grid sm:grid-cols-2 gap-2">
            <input type="hidden" name="jobId" value={r.id} />
            <Field label="Their email"><Input name="email" type="email" required maxLength={254} autoComplete="off" /></Field>
            <Field label="Their name (optional)"><Input name="name" maxLength={120} autoComplete="off" /></Field>
          </ActForm>
          {r.suppliers.length > 0 && <ul className="grid gap-1 text-[13px] text-ink-2">{r.suppliers.map((s) => <li key={s.id}>{s.name ? `${s.name}, ` : ""}{s.email} · {s.claimed_at ? "joined" : s.withdrawn_at ? "withdrawn" : new Date(s.expires_at) <= new Date() ? "link expired" : `invited ${when(new Date(s.created_at))}`}</li>)}</ul>}
        </div>
      )}
    </section>
  );
}
