// The member's view of their checks: each one a dated row naming who checked it (SPEC §Account · 11, U4).
import { fmtDate, type Fmt } from "@/core/when";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { Card, Pill, Field, Textarea, Input } from "@/ui/prim";
import { FileInput } from "@/ui/FileInput";
import { ActForm } from "@/ui/ActForm";
import { SettingsRoom } from "@/modules/accounts/ui/settings/SettingsRoom";
import { startCheckAction, attachCheckDocumentAction, removeCheckDocumentAction } from "@/app/_actions/verification";
import { checksFor, documentsOf } from "../queries";
import { MAX_CHECK_DOCUMENTS } from "../acts/documents";
import { KIND_LABEL, checkRef } from "../schema";
import { stateWord } from "@/ui/labels";

const WHY: Record<keyof typeof KIND_LABEL, string> = {
  person: "Needed before you take work. A reviewer confirms you are who you say.",
  entity: "Confirms the company exists and you may act for it.",
  investor: "Needed to see and back raises in the Capital tab. Confirms investor status by region: US accredited, UK statement (renewed yearly), or EU country rules.",
  raiser: "Needed to post a raise in the Capital tab. Confirms the company, the founder and the raise's documents.",
  raise_closed: "Earns the accredited raiser badge, shown across Pantara and on every raise you post. Proves you closed a raise.",
};
const WHY_SOLO: Partial<Record<keyof typeof KIND_LABEL, string>> = { investor: "Needed to see and back raises in the Capital tab. Confirms your investor status by region." };
/** What to attach, said plainly: the reviewer's list, not a form's (client call 2026-10-19, item 21). */
const DOCS: Record<keyof typeof KIND_LABEL, string> = {
  person: "A passport, driving licence or national identity card. A clear photo or a PDF.",
  entity: "The certificate of incorporation, and something showing you may act for the company (a register extract or a board letter).",
  investor: "Proof by region. US: a third party's accredited-investor letter, or a written statement with a minimum investment of $200,000 (a person) or $1 million (a company). UK: a signed high-net-worth or sophisticated-investor statement from the last 12 months. EU: what your country asks.",
  raiser: "The financials, who owns the shares (the cap table) and the pitch. The company check and an identity check on the account come first.",
  raise_closed: "Proof the raise closed: the filing made after a US private raise (Form D), or the record of new shares issued in the UK (SH01). The raiser check comes first.",
};
/** A check's state as people say it: under review, not "started". */
const CHIP: Record<string, string> = { started: "Under review", passed: "Passed", failed: "Not passed", expired: "Expired" };
const CHIP_HUE: Record<string, { room: string; deep: string } | undefined> = {
  started: { room: "var(--color-held-room)", deep: "var(--color-held-deep)" }, passed: { room: "var(--color-verified-room)", deep: "var(--color-verified-deep)" },
  failed: { room: "var(--color-disputed-room)", deep: "var(--color-disputed-deep)" },
};
const size = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

/** What happens after Start, said where the check waits: who looks at it, how the member hears, and what it opens. */
const NEXT: Record<keyof typeof KIND_LABEL, string> = {
  person: "A person at Pantara checks it by hand. You get an email and a notification when it is decided; Accept opens on every job the moment it passes.",
  entity: "A person at Pantara checks it by hand. You get an email and a notification when it is decided.",
  investor: "A person at Pantara checks it by hand. You get an email and a notification when it is decided; the Capital tab opens the moment it passes.",
  raiser: "A person at Pantara checks it by hand. You get an email and a notification when it is decided; you can post raises the moment it passes.",
  raise_closed: "A person at Pantara checks the filing by hand. You get an email and a notification when it is decided; the badge shows the moment it passes.",
};

/** Checklist 16-17: Stripe checks a person; a person at Pantara only when Stripe cannot decide. Nothing to upload either way. */
const BY_STRIPE = "Stripe checks your document and a selfie, usually within minutes. You get an email and a notification when it is decided; Accept opens on every job the moment it passes. Setting up getting paid with Stripe (Money → Payouts) also counts: you are never checked twice.";
const BY_PERSON = "Stripe could not decide on its own, so a person at Pantara is checking what you sent to Stripe. You get an email and a notification when it is decided; there is nothing to do now.";

export async function VerificationRoom({ actor, timezone }: { actor: Actor; timezone: Fmt | string }) {
  const checks = await checksFor(actor.personId, actor.companyId);
  const docs = await documentsOf(checks.map((c) => c.id));
  const canCompany = allowed(actor, "company.record", null);
  const solo = actor.companyKind === "individual"; // an individual has no company to check; their identity check is the whole of it
  const kinds = (["person", "entity", "raiser", "raise_closed", "investor"] as const).filter((k) => k === "person" || (actor.companyId && !(solo && (k === "entity" || k === "raiser" || k === "raise_closed"))));
  return (
    <SettingsRoom id="verification" title="Verification" sub="Every check is dated and signed by its reviewer.">
      <div className="grid gap-3">
        {kinds.map((kind) => {
          const own = checks.filter((c) => c.kind === kind);
          const latest = own[0];
          const open = latest && (latest.state === "started" || latest.state === "passed");
          const can = kind === "person" ? { ok: true as const } : canCompany;
          return (
            <Card key={kind} tone="sunk" className="py-3">
              <div className="grid gap-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="text-[13.5px] min-w-0 flex-[1_1_260px]">
                    <div className="font-semibold flex items-center gap-2 flex-wrap"><span>{KIND_LABEL[kind]}</span>{latest && <Pill hue={CHIP_HUE[latest.state]}>{CHIP[latest.state] ?? stateWord("check", latest.state)}</Pill>}</div>
                    <div className="text-ink-3 text-[12px]">{(solo && WHY_SOLO[kind]) || WHY[kind]}</div>
                  </div>
                  {!open && !can.ok && <span className="text-[12px] text-ink-3">{can.why}</span>}
                  {!open && can.ok && kind === "person" && <ActForm action={startCheckAction} submit={latest ? "Start again" : "Start"} tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="kind" value={kind} /></ActForm>}
                </div>
                {/* a check with a note: the box under the title, full width, and Start under it, like the identity check's row (2026-10-23) */}
                {!open && can.ok && kind !== "person" && (
                  <ActForm action={startCheckAction} submit={latest ? "Start again" : "Start"} tone="line" follow={false} className="grid gap-2 max-w-[620px]">
                    <input type="hidden" name="kind" value={kind} />
                    <Field label="Anything the reviewer should know" hint="Optional."><Textarea name="note" maxLength={500} rows={2} /></Field>
                  </ActForm>
                )}
              </div>
              {latest?.state === "started" && <p className="mt-3 rounded-[12px] bg-surface px-3 py-2 text-[13px] leading-[1.45]">{latest.provider === "stripe" ? (latest.needs_review ? BY_PERSON : BY_STRIPE) : NEXT[kind]}</p>}
              {latest?.state === "passed" && latest.provider === "stripe" && latest.notes && <p className="mt-3 text-[12.5px] text-ink-2">{latest.notes}</p>}
              {latest?.state === "started" && latest.provider !== "stripe" && (() => {
                const mine = docs.filter((d) => d.check_id === latest.id);
                return (
                  <div className="mt-3 rounded-[12px] bg-surface px-3 py-3 grid gap-2.5">
                    <div className="text-[13px]"><b>Documents for the reviewer</b> <span className="text-ink-2">· {DOCS[kind]} Stored encrypted; only you and Pantara&apos;s reviewers can open them.</span></div>
                    {mine.length > 0 && (
                      <ul className="grid gap-1.5">
                        {mine.map((d) => (
                          <li key={d.id} className="flex items-center justify-between gap-3 flex-wrap text-[13px]">
                            <span className="min-w-0">{d.added_by === actor.personId ? <a className="underline font-semibold" href={`/f/${d.file_id}`}>{d.label}</a> : <b>{d.label}</b>}
                              <span className="text-ink-2"> · {d.mime === "application/pdf" ? "PDF" : "image"}, {size(Number(d.bytes))}{d.added_by !== actor.personId && " · added by someone else on the company"}</span></span>
                            {d.added_by === actor.personId && <ActForm action={removeCheckDocumentAction} submit="Remove" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="documentId" value={d.id} /></ActForm>}
                          </li>
                        ))}
                      </ul>
                    )}
                    {mine.length < MAX_CHECK_DOCUMENTS && can.ok ? (
                      <ActForm action={attachCheckDocumentAction} submit="Attach" tone="dark" follow={false} className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 items-start">
                        <input type="hidden" name="checkId" value={latest.id} />
                        <Field label="What it is"><Input name="label" maxLength={80} required placeholder={kind === "person" ? "Passport" : kind === "entity" ? "Certificate of incorporation" : "Investor statement"} /></Field>
                        <Field label="File" hint="PDF, PNG, JPEG or WebP, up to 10 MB."><FileInput name="file" required accept="application/pdf,image/png,image/jpeg,image/webp" /></Field>
                      </ActForm>
                    ) : mine.length >= MAX_CHECK_DOCUMENTS ? <p className="text-[12.5px] text-ink-2">That is the most a check takes ({MAX_CHECK_DOCUMENTS}). Remove one to add another.</p> : null}
                  </div>
                );
              })()}
              {own.length > 0 && (
                <ul className="mt-3 grid gap-1 text-[12.5px] text-ink-2">
                  {own.map((c) => (
                    <li key={c.id}>
                      {/* one date a line: when it was decided, or when it began if it is not decided yet ("20 Oct · Passed on 20 Oct" said it twice) */}
                      {c.checked_at ? <>{CHIP[c.state] ?? stateWord("check", c.state)} on {fmtDate(c.checked_at, timezone)}{fmtDate(c.created_at, timezone) !== fmtDate(c.checked_at, timezone) && <> (started {fmtDate(c.created_at, timezone)})</>}</> : <>Started on {fmtDate(c.created_at, timezone)}</>}
                      {c.checked_at && <> by {c.checked_by_staff ? <>a named member of Pantara&apos;s staff, check <span className="font-mono">{checkRef(c.id)}</span></> : c.provider}</>}{/* who checked is on the row, by reference: support names them on request; their name and address stay off members' screens (26 C-17, 24 E-14) */}
                      {c.state === "failed" && c.notes && <> · {c.notes}</>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          );
        })}
      </div>
    </SettingsRoom>
  );
}
