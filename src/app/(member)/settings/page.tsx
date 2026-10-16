import { fmtDate, fmtDateTime } from "@/core/when";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { heldForMe } from "@/modules/messages/queries";
import { sessionsFor, settingsFor, companiesOf, termsStatus, exportStatus, deletionStatus, socialLinksOf } from "@/modules/accounts/queries";
import { membersOf, openInvitesOf, companyById, fieldsOf, allFields } from "@/modules/companies/queries";
import { Room, Display, Lead, Field, Input, Select, Textarea, Meta, Pill, Card } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/settings";
import { TwoFactor } from "./two-factor";
import { VerificationRoom } from "@/modules/verification/ui/VerificationRoom";
import { NotificationPrefs } from "@/modules/notifications/ui/NotificationPrefs";
import { RecordRoom } from "@/modules/records/ui/RecordRoom";

export const metadata = { title: "Settings" };

const TZ = ["Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Lisbon", "Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "America/New_York", "America/Los_Angeles", "UTC"];

export default async function Settings() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/settings");
  const [me, sessions, companies, terms, exp, del, links] = await Promise.all([
    settingsFor(actor.personId), sessionsFor(actor.personId, actor.sessionId), companiesOf(actor.personId), termsStatus(actor.personId), exportStatus(actor.personId), deletionStatus(actor.personId), socialLinksOf(actor.companyId, actor.personId),
  ]);
  const company = actor.companyId ? await companyById(actor.companyId) : null;
  const [members, invites, fields, catalogue] = actor.companyId ? await Promise.all([membersOf(actor.companyId), openInvitesOf(actor.companyId), fieldsOf(actor.companyId), allFields()]) : [[], [], { worked: [], wanted: [] }, []];
  const held = actor.companyId ? await heldForMe(actor.companyId) : 0;
  const canEdit = allowed(actor, "company.edit", null);
  const canManage = allowed(actor, "company.manage_members", null);

  return (
    <div className="grid gap-6 pt-2 max-w-[860px]">
      <div>
        <Display>Settings</Display>
        <Lead className="mt-2">One place for your account, your company, your privacy and your notifications. Changing anything takes effect on the next screen.</Lead>
        <nav className="mt-3 flex gap-2 flex-wrap text-[12.5px]">
          {["account", "security", "verification", "sessions", "company", "record", "people", "notifications", "privacy", "data"].map((t) => <a key={t} href={`#${t}`} className="rounded-full bg-sunk px-3 py-1 hover:bg-line">{t}</a>)}
        </nav>
      </div>

      {terms.mustReaccept && terms.current && (
        <Room tone="soft">
          <Meta>The terms changed</Meta>
          <p className="text-[14px] mt-2">Version {terms.current.version} is a material change. Accept it to keep acting; reading needs nothing.</p>
          <ActForm action={A.acceptTermsAction} submit={`Accept version ${terms.current.version}`} className="mt-3"><input type="hidden" name="termsVersionId" value={terms.current.id} /></ActForm>
        </Room>
      )}

      <Room id="account" as="section">
        <Meta>Account</Meta>
        <ActForm action={A.profileAction} submit="Save profile" tone="dark" className="mt-4 grid gap-4">
          <Field label="Your name"><Input name="name" defaultValue={me.name ?? ""} maxLength={120} /></Field>
          <Field label="Headline"><Input name="headline" defaultValue={me.headline ?? ""} maxLength={160} /></Field>
          <Field label="Personal profile" hint="Shown alongside the company record when you choose to attach it."><Textarea name="bio" defaultValue={me.bio ?? ""} maxLength={2000} /></Field>
        </ActForm>
        <ActForm action={A.settingsAction} submit="Save preferences" tone="dark" className="mt-6 grid md:grid-cols-3 gap-4">
          <Field label="Timezone"><Select name="timezone" defaultValue={me.timezone}>{TZ.map((z) => <option key={z}>{z}</option>)}</Select></Field>
          <Field label="Currency" hint="The default for what you post and plan. Every figure on a screen stays in its job's own currency; nothing is converted."><Select name="currency" defaultValue={me.currency}>{["GBP", "EUR", "USD", "USDC"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Date format"><Select name="dateFormat" defaultValue={me.date_format}>{["dd MMM yyyy", "yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
        </ActForm>
        <div className="mt-6">
          <Meta>Email · {me.email}{me.email_pending && <> · changing to {me.email_pending}</>}</Meta>
          {me.email_pending ? (
            <ActForm action={A.confirmEmailAction} submit="Confirm new address" tone="dark" className="mt-3 grid gap-3 max-w-[320px]"><Field label="Code sent to the new address"><Input name="code" inputMode="numeric" maxLength={6} /></Field></ActForm>
          ) : (
            <ActForm action={A.emailAction} submit="Change email" tone="quiet" className="mt-3 grid md:grid-cols-2 gap-3">
              <Field label="New email"><Input name="email" type="email" /></Field>
              <Field label="Your password"><Input name="password" type="password" autoComplete="current-password" /></Field>
            </ActForm>
          )}
        </div>
      </Room>

      <Room id="security" as="section">
        <Meta>Security</Meta>
        <ActForm action={A.passwordAction} submit="Change password" tone="dark" className="mt-4 grid md:grid-cols-2 gap-3">
          <Field label="Current password"><Input name="current" type="password" autoComplete="current-password" /></Field>
          <Field label="New password" hint="At least 12 characters. Every other device is signed out."><Input name="next" type="password" minLength={12} autoComplete="new-password" /></Field>
        </ActForm>
        <div className="mt-6"><TwoFactor enabled={!!me.totp_enabled_at} /></div>
      </Room>

      <VerificationRoom actor={actor} timezone={actor.settings} />

      <Room id="sessions" as="section">
        <Meta>Sessions and devices</Meta>
        <div className="grid gap-2 mt-4">
          {sessions.map((s) => (
            <Card key={s.id} tone="sunk" className="flex items-center justify-between gap-3 py-3">
              <div className="text-[13.5px]">
                <div className="font-semibold">{s.device_label}{s.current && <Pill className="ml-2">this device</Pill>}</div>
                <div className="text-ink-3 text-[12px]">began {fmtDateTime(s.created_at, actor.settings)}{s.country && ` · ${s.country}`} · last seen {fmtDateTime(s.last_seen_at, actor.settings)}</div>
              </div>
              <ActForm action={A.endSessionAction} submit={s.current ? "Sign out" : "End"} tone="line" follow={s.current}><input type="hidden" name="sessionId" value={s.id} /></ActForm>
            </Card>
          ))}
        </div>
        {sessions.length > 1 && <ActForm action={A.endOthersAction} submit="Sign every other device out" tone="quiet" className="mt-3" follow={false}><span /></ActForm>}
      </Room>

      {company && (
        <Room id="company" as="section">
          <Meta>Company · @{company.handle}</Meta>
          {companies.length > 1 && (
            <div className="mt-3 flex gap-2 flex-wrap items-center text-[13px]">
              <span className="text-ink-3">You are on {companies.length} companies:</span>
              {companies.map((c) => c.id === actor.companyId ? <Pill key={c.id}>{c.name} · {c.role}</Pill> : (
                <ActForm key={c.id} action={A.switchCompanyAction} submit={`Act as ${c.name}`} tone="line"><input type="hidden" name="companyId" value={c.id} /></ActForm>
              ))}
            </div>
          )}
          <div className="mt-4">
            <Meta>Links</Meta>
            {links.length === 0 ? <p className="text-[13px] text-ink-3 mt-1">None yet. A company link shows on the record; a personal one stays on your profile.</p> : (
              <ul className="mt-1 grid gap-1 text-[13px]">{links.map((l) => <li key={l.id} className="flex items-center gap-2 flex-wrap"><Pill>{l.kind}</Pill><a className="underline break-all" href={l.url} rel="noopener noreferrer">{l.url}</a>{l.person_id && <span className="text-ink-3">· yours</span>}
                {(l.person_id === actor.personId || (l.company_id && canEdit.ok)) && <ActForm action={A.socialRemoveAction} submit="Remove" tone="line" follow={false} className="inline-block"><input type="hidden" name="id" value={l.id} /></ActForm>}</li>)}</ul>
            )}
            <ActForm action={A.socialAddAction} submit="Add link" tone="line" follow={false} className="mt-2 flex gap-2 items-end flex-wrap">
              <Field label="Kind"><Select name="kind" defaultValue="website">{["website", "linkedin", "x", "github", "other"].map((k) => <option key={k} value={k}>{k}</option>)}</Select></Field>
              <Field label="Link (https://…)"><Input name="url" type="url" required maxLength={500} placeholder="https://" /></Field>
              {canEdit.ok && <label className="flex items-center gap-2 text-[13px] pb-3"><input type="checkbox" name="onCompany" defaultChecked /> On the company</label>}
            </ActForm>
          </div>
          {canEdit.ok ? (
            <>
              <ActForm action={A.companyAction} submit="Save company" tone="dark" className="mt-4 grid md:grid-cols-2 gap-4">
                <Field label="Name"><Input name="name" defaultValue={company.name} maxLength={120} /></Field>
                <Field label="Trade"><Input name="trade" defaultValue={company.trade ?? ""} maxLength={120} /></Field>
                <Field label="Location"><Input name="location" defaultValue={company.location ?? ""} maxLength={120} /></Field>
                <Field label="Size"><Select name="size" defaultValue={company.size ?? ""}><option value="">—</option>{["1", "2-10", "11-50", "51-200", "201+"].map((s) => <option key={s}>{s}</option>)}</Select></Field>
                <div className="md:col-span-2"><Field label="Description"><Textarea name="description" defaultValue={company.description ?? ""} maxLength={4000} /></Field></div>
                <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="inDirectory" defaultChecked={company.in_directory} /> Appear in the public directory and search</label>
              </ActForm>
              <ActForm action={A.fieldsAction} submit="Save fields" tone="dark" className="mt-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div><Meta>Fields you have worked in</Meta><div className="grid gap-1 mt-2">{catalogue.map((f) => <label key={f.id} className="text-[13px] flex gap-2"><input type="checkbox" name="worked" value={f.id} defaultChecked={fields.worked.includes(f.id)} />{f.name}</label>)}</div></div>
                  <div><Meta>Fields you want to be found for</Meta><div className="grid gap-1 mt-2">{catalogue.map((f) => <label key={f.id} className="text-[13px] flex gap-2"><input type="checkbox" name="wanted" value={f.id} defaultChecked={fields.wanted.includes(f.id)} />{f.name}</label>)}</div></div>
                </div>
              </ActForm>
              <ActForm action={A.handleAction} submit="Change address" tone="quiet" className="mt-6 max-w-[360px]">
                <Field label="Handle (your record's web address)" hint="The old handle keeps redirecting here."><Input name="handle" defaultValue={company.handle} pattern="[a-z0-9][a-z0-9-]{1,28}[a-z0-9]" /></Field>
              </ActForm>
            </>
          ) : <p className="text-[13px] text-ink-3 mt-3">{canEdit.why}</p>}
        </Room>
      )}

      {company && <RecordRoom actor={actor} />}

      {company && (
        <Room id="people" as="section">
          <Meta>People on this account</Meta>
          <div className="grid gap-2 mt-4">
            {members.map((m) => (
              <Card key={m.id} tone="sunk" className="flex items-center justify-between gap-3 py-3 flex-wrap">
                <div className="text-[13.5px]"><span className="font-semibold">{m.name ?? m.email}</span> {m.name && <span className="text-ink-3">{m.email}</span>} <Pill className="ml-1">{m.role}</Pill></div>
                {canManage.ok && (
                  <div className="flex gap-2 flex-wrap">
                    {!(m.person_id === actor.personId && m.role === "owner" && members.filter((x) => x.role === "owner").length === 1) && <ActForm action={A.roleAction} submit={m.person_id === actor.personId ? "Change my role" : "Set role"} tone="line" className="flex items-center gap-2">
                      <input type="hidden" name="personId" value={m.person_id} />
                      <Select name="role" aria-label="Role" defaultValue={m.role} className="w-auto py-1.5">{["owner", "manager", "viewer"].map((r) => <option key={r}>{r}</option>)}</Select>
                    </ActForm>}
                    {m.person_id !== actor.personId && <ActForm action={A.transferAction} submit="Hand ownership over" tone="line"><input type="hidden" name="personId" value={m.person_id} /></ActForm>}
                    {m.person_id !== actor.personId && <ActForm action={A.removeMemberAction} submit="Remove" tone="line"><input type="hidden" name="personId" value={m.person_id} /></ActForm>}
                  </div>
                )}
              </Card>
            ))}
          </div>
          {canManage.ok ? (
            <>
              <ActForm action={A.inviteAction} submit="Invite" tone="dark" className="mt-5 grid md:grid-cols-[1fr_160px] gap-3">
                <Field label="Colleague's email"><Input name="email" type="email" required /></Field>
                <Field label="Role"><Select name="role" aria-label="Role" defaultValue="manager"><option value="owner">owner · anything</option><option value="manager">manager · post, accept, message</option><option value="viewer">viewer · read only</option></Select></Field>
              </ActForm>
              {invites.length > 0 && <div className="grid gap-2 mt-4">{invites.map((i) => (
                <Card key={i.id} tone="sunk" className="flex items-center justify-between py-3 text-[13px]"><span>{i.email} · {i.role} · until {fmtDate(i.expires_at, actor.settings)}</span><ActForm action={A.withdrawInviteAction} submit="Withdraw" tone="line"><input type="hidden" name="inviteId" value={i.id} /></ActForm></Card>
              ))}</div>}
            </>
          ) : <p className="text-[13px] text-ink-3 mt-3">{canManage.why}</p>}
        </Room>
      )}

      <NotificationPrefs personId={actor.personId} />

      <Room id="privacy" as="section">
        <Meta>Privacy</Meta>
        <ActForm action={A.settingsAction} submit="Save" tone="dark" className="mt-4 max-w-[420px]">
          <Field label="Who may write to you" hint={held > 0 ? `Enforced when a message is sent: ${held} message${held === 1 ? " is" : "s are"} held under this rule right now; they arrive if you open up.` : "Enforced when a message is sent, not just shown."}>
            <Select name="contactRule" defaultValue={me.contact_rule}><option value="anyone">Anyone</option><option value="worked_with">Companies I have worked with</option><option value="nobody">Nobody</option></Select>
          </Field>
        </ActForm>
        <ActForm action={A.consentAction} submit="Save" tone="quiet" className="mt-4">
          <input type="hidden" name="key" value="analytics" />
          <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="allowed" defaultChecked={!!me.consents.analytics} /> Allow non-essential analytics</label>
        </ActForm>
      </Room>

      <Room id="data" as="section">
        <Meta>Your data</Meta>
        <p className="text-[13.5px] text-ink-2 mt-2">Everything the platform holds about you as a person, as one file: your account, settings, sessions, notifications, messages and vouches. Jobs, offers and other company rows stay with the company. {exp && `Last export: ${exp.state}${exp.done_at ? ` on ${fmtDate(exp.done_at, actor.settings)}` : ""}.`}</p>
        <div className="mt-3 flex items-center gap-3 flex-wrap">
          <ActForm action={A.exportAction} submit="Build my export" tone="quiet" follow={false}><span /></ActForm>
          {exp?.state === "done" && exp.file_id && <a className="underline text-[13px]" href={`/f/${exp.file_id}`}>Download the last one</a>}
        </div>
        <div className="mt-6">
          <Meta>Close the account</Meta>
          {del ? (
            <div className="mt-2 text-[13.5px]">Closing on {fmtDate(del.scheduled_for, actor.settings)}.<ActForm action={A.cancelDeleteAction} submit="Cancel" tone="line" follow={false}><span /></ActForm></div>
          ) : (
            <ActForm action={A.deleteAction} submit="Close my account" tone="line" className="mt-2 grid md:grid-cols-2 gap-3 max-w-[560px]">
              <p className="md:col-span-2 text-[13px] text-ink-2">What is removed: your email, name, profile, password, second factor, sessions, notifications and links. What is kept, under the terms: completed work on company records, the messages and posts you wrote (unsigned), support tickets, identity checks and their files, and the record of what you agreed to. Seven days&apos; grace.</p>
              <Field label="Your password"><Input name="password" type="password" /></Field>
              <Field label={'Type "delete my account"'}><Input name="confirm" /></Field>
            </ActForm>
          )}
        </div>
      </Room>
    </div>
  );
}
