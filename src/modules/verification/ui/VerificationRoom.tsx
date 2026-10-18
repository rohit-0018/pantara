// The member's view of their checks: each one a dated row naming who checked it (SPEC §Account · 11, U4).
import { fmtDate, type Fmt } from "@/core/when";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { Room, Meta, Card, Pill, Field, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { startCheckAction } from "@/app/_actions/verification";
import { checksFor } from "../queries";
import { KIND_LABEL, checkRef } from "../schema";
import { stateWord } from "@/ui/labels";

const WHY: Record<keyof typeof KIND_LABEL, string> = {
  person: "Needed before you take work. A reviewer confirms you are who you say.",
  entity: "Confirms the company exists and you may act for it.",
  investor: "Needed to take capital jobs. Confirms investor status for the company.",
};
const WHY_SOLO: Partial<Record<keyof typeof KIND_LABEL, string>> = { investor: "Needed to take capital jobs. Confirms your investor status." };
/** What happens after Start, said where the check waits: who looks at it, how the member hears, and what it opens. */
const NEXT: Record<keyof typeof KIND_LABEL, string> = {
  person: "Under review. A person at Pantara checks it by hand. You get an email and a notification when it is decided; Accept opens on every job the moment it passes.",
  entity: "Under review. A person at Pantara checks it by hand. You get an email and a notification when it is decided.",
  investor: "Under review. A person at Pantara checks it by hand. You get an email and a notification when it is decided; capital jobs open the moment it passes.",
};

export async function VerificationRoom({ actor, timezone }: { actor: Actor; timezone: Fmt | string }) {
  const checks = await checksFor(actor.personId, actor.companyId);
  const canCompany = allowed(actor, "company.edit", null);
  const solo = actor.companyKind === "individual"; // an individual has no company to check; their identity check is the whole of it
  const kinds = (["person", "entity", "investor"] as const).filter((k) => k === "person" || (actor.companyId && !(solo && k === "entity")));
  return (
    <Room id="verification" as="section">
      <Meta>Verification</Meta>
      <p className="text-[13.5px] text-ink-2 mt-2">Every check is dated and signed by its reviewer.</p>
      <div className="grid gap-3 mt-4">
        {kinds.map((kind) => {
          const own = checks.filter((c) => c.kind === kind);
          const latest = own[0];
          const open = latest && (latest.state === "started" || latest.state === "passed");
          const can = kind === "person" ? { ok: true as const } : canCompany;
          return (
            <Card key={kind} tone="sunk" className="py-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="text-[13.5px]">
                  <div className="font-semibold">{KIND_LABEL[kind]}{latest && <Pill className="ml-2">{stateWord("check", latest.state)}</Pill>}</div>
                  <div className="text-ink-3 text-[12px]">{(solo && WHY_SOLO[kind]) || WHY[kind]}</div>
                </div>
                {!open && (can.ok ? (
                  <ActForm action={startCheckAction} submit={latest ? "Start again" : "Start"} tone="line" follow={false} className="grid gap-2">
                    <input type="hidden" name="kind" value={kind} />
                    {kind !== "person" && <Field label="Anything the reviewer should know"><Textarea name="note" maxLength={500} rows={2} /></Field>}
                  </ActForm>
                ) : <span className="text-[12px] text-ink-3">{can.why}</span>)}
              </div>
              {latest?.state === "started" && <p className="mt-3 rounded-[12px] bg-surface px-3 py-2 text-[13px] leading-[1.45]">{NEXT[kind]}</p>}
              {own.length > 0 && (
                <ul className="mt-3 grid gap-1 text-[12.5px] text-ink-2">
                  {own.map((c) => (
                    <li key={c.id}>
                      {fmtDate(c.created_at, timezone)} · {stateWord("check", c.state)}
                      {c.checked_at && <> on {fmtDate(c.checked_at, timezone)} by {c.checked_by_staff ? <>a named member of Pantara&apos;s staff, check <span className="font-mono">{checkRef(c.id)}</span></> : c.provider}</>}{/* who checked is on the row, by reference: support names them on request; their name and address stay off members' screens (26 C-17, 24 E-14) */}
                      {c.state === "failed" && c.notes && <> · {c.notes}</>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          );
        })}
      </div>
    </Room>
  );
}
