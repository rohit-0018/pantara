// Your data: take everything with you, or close the account (with the grace period and what is kept said before you commit).
import type { Actor } from "@/core/session";
import { fmtDate } from "@/core/when";
import { Field, Input } from "@/ui/prim";
import { Label } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/settings";
import { SettingsRoom, Well } from "./SettingsRoom";
import { closingBlocked, type ClosingPlan } from "../../closing";
import { EXPORTED, NOT_EXPORTED, GROUP_LABEL, EXPORT_DAYS, exportLive, type Group } from "../../export-contents";

const GROUPS = Object.keys(GROUP_LABEL) as Group[];

type Exp = { state: string; done_at: Date | string | null; file_id: string | null } | null | undefined;
type Del = { scheduled_for: Date | string } | null | undefined;

export function DataRoom({ actor, exp, del, plan }: { actor: Actor; exp: Exp; del: Del; plan: ClosingPlan }) {
  const blocked = closingBlocked(plan);
  return (
    <SettingsRoom id="data" title="Your data" sub="Take everything with you, or close the account.">
      <Well label="Export">
        {/* how it works and what is in it, from the list the export job reads (client call 2026-10-19, item 20) */}
        <ol className="grid gap-1.5 text-[13.5px] text-ink-2 list-decimal pl-5 max-w-[68ch]">
          <li>Press <b className="text-ink">Build my export</b>. Pantara gathers everything it holds about you as a person, in the background; it takes a minute or so.</li>
          <li>A notice and an email say when it is ready. It is one file (JSON, which any text editor or spreadsheet tool opens), with a readme inside saying what each part is.</li>
          <li>Download it here or from the email, signed in as you. Nobody else can open it, not your company and not Pantara staff, and it is stored encrypted. The link stops working after {EXPORT_DAYS} days; build a new one any time.</li>
        </ol>
        <details className="text-[13.5px] max-w-[68ch]">
          <summary className="cursor-pointer font-semibold">What is in the file</summary>
          <div className="grid gap-3 mt-3">
            {GROUPS.map((g) => (
              <section key={g} aria-label={GROUP_LABEL[g]}>
                <h4 className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">{GROUP_LABEL[g]}</h4>
                <ul className="list-disc pl-5 text-ink-2">{EXPORTED.filter((p) => p.group === g).map((p) => <li key={p.key ?? p.table}>{p.says}</li>)}</ul>
              </section>
            ))}
            <p className="text-ink-2">Your company&apos;s own rows, such as its record and what its other people did, are the company&apos;s to export.</p>
            <section aria-label="Not in the file">
              <h4 className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">Not in the file, and why</h4>
              <ul className="list-disc pl-5 text-ink-2">{Object.values(NOT_EXPORTED).map((w) => <li key={w}>{w}</li>)}</ul>
            </section>
          </div>
        </details>
        {exp && <p className="text-[13px] text-ink-2">Last export: {exp.state}{exp.done_at ? ` on ${fmtDate(exp.done_at, actor.settings)}` : ""}{exp.state === "done" && exp.done_at && !exportLive(exp.done_at) ? ", and its link has run out" : ""}.</p>}
        <div className="flex items-center gap-3 flex-wrap">
          <ActForm action={A.exportAction} submit="Build my export" tone="quiet" follow={false}><span /></ActForm>
          {exp?.state === "done" && exp.file_id && exp.done_at && exportLive(exp.done_at) && <a className="underline text-[13px]" href={`/f/${exp.file_id}`} download>Download the last one</a>}
        </div>
      </Well>
      <div className="rounded-[20px] p-4 md:p-5 grid gap-3" style={{ background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>
        <Label tone="var(--color-disputed-deep)">Close the account</Label>
        {del ? (
          <div className="text-[13.5px]">Closing on {fmtDate(del.scheduled_for, actor.settings)}.<ActForm action={A.cancelDeleteAction} submit="Cancel" tone="line" follow={false}><span /></ActForm></div>
        ) : (
          <ActForm action={A.deleteAction} submit="Close my account" tone="line" className="grid md:grid-cols-2 gap-3 max-w-[620px]">
            <p className="md:col-span-2 text-[13px]">What is removed: your email, name, profile, password, second factor, sessions, notifications and links. What is kept, under the terms: completed work on company records, the messages and posts you wrote (unsigned), support tickets, identity checks and their files, and the record of what you agreed to. Seven days&apos; grace.</p>
            {/* what happens to each company the person is on, said before they commit (SPEC §Settings · 8) */}
            {(plan.closes.length > 0 || plan.leaves.length > 0) && (
              <ul className="md:col-span-2 text-[13px] grid gap-1 list-disc pl-5">
                {plan.closes.map((c) => <li key={c.id}>{c.kind === "individual" ? <>Your record @{c.handle} closes with the account</> : <><b>{c.name}</b> closes with the account, since you are the only person on it</>}: it stops appearing in the directory, search and the market, cannot act and cannot be found. Work it completed stays on the records of the companies it worked with.</li>)}
                {plan.leaves.map((c) => <li key={c.id}>You leave <b>{c.name}</b>; it carries on without you.</li>)}
              </ul>
            )}
            {blocked && <p className="md:col-span-2 text-[13px] font-semibold">Not yet: {blocked}</p>}
            <Field label="Your password"><Input name="password" type="password" /></Field>
            <Field label={'Type "delete my account"'}><Input name="confirm" /></Field>
          </ActForm>
        )}
      </div>
    </SettingsRoom>
  );
}
