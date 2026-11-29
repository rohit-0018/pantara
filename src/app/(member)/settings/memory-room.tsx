// Settings → Privacy → Studio memory (design/31 G5): what the Studio remembers about this person for this company, each fact with Forget,
// all of it with Forget everything, and the switch that stops it reading or saving anything.
import type { Actor } from "@/core/session";
import { fmtDate } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { InstantForm } from "@/ui/InstantForm";
import { Switch } from "@/ui/Switch";
import { memoriesOf, styleOf } from "@/modules/agent/queries";
import { SettingsRoom, Rows, Row } from "@/modules/accounts/ui/settings/SettingsRoom";
import { forgetMemoryAction, setMemoryAction, setStyleAction } from "@/app/_actions/agent";

export async function MemoryRoom({ actor, tz }: { actor: Actor; tz: string }) {
  const { on, rows } = await memoriesOf(actor, { evenOff: true });
  return (
    <SettingsRoom id="studio-memory" title="Studio memory" sub="Short facts the Studio keeps about you and your business, so you never have to say them twice. Only you see them.">
      <Rows>
        <Row title="Let the Studio remember" sub={on ? "It saves what will still matter next month and reads it in every conversation." : "Off: nothing is read or saved. What it kept stays below until you forget it."}>
          <InstantForm action={setMemoryAction} className="flex items-center gap-3 flex-row-reverse"><Switch name="on" label="Let the Studio remember" defaultChecked={on} /></InstantForm>
        </Row>
        {rows.map((m) => (
          <Row key={m.id} title={<span className="font-normal">{m.body}</span>} sub={`Saved ${fmtDate(m.created_at, tz)}`}>
            <ActForm action={forgetMemoryAction} submit="Forget" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="id" value={m.id} /></ActForm>
          </Row>
        ))}
        {on && !rows.length && <Row title="Nothing yet" sub="Tell the Studio about your business, or say “remember that…”." />}
        {rows.length > 1 && (
          <Row title="Forget everything">
            <ActForm action={forgetMemoryAction} submit="Forget everything" tone="line" follow={false} confirm="Forget everything the Studio remembers about you here?" className="[&>div]:mt-0"><input type="hidden" name="all" value="1" /></ActForm>
          </Row>
        )}
      </Rows>
    </SettingsRoom>
  );
}

/** Settings → How the Studio answers you (client feedback 2026-11-29): plain by default, operator for someone who knows the field. */
export async function StyleRoom({ actor }: { actor: Actor }) {
  const style = await styleOf(actor.personId);
  return (
    <SettingsRoom id="studio-style" title="How the Studio answers you" sub="Plain explains every term and keeps sentences short. Operator is dense and exact, for people who know their field.">
      <Rows>
        <Row title="Operator answers" sub={style === "operator" ? "On: no basics, the field's own terms, figures and tables over prose." : "Off: plain answers, any term explained the first time."}>
          <InstantForm action={setStyleAction} className="flex items-center gap-3 flex-row-reverse"><Switch name="operator" label="Operator answers" defaultChecked={style === "operator"} /></InstantForm>
        </Row>
      </Rows>
    </SettingsRoom>
  );
}
