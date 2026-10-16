import { fmtDate, fmtDateTime } from "@/core/when";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { heldForMe } from "@/modules/messages/queries";
import { sessionsFor, settingsFor, companiesOf, termsStatus, exportStatus, deletionStatus, socialLinksOf } from "@/modules/accounts/queries";
import { membersOf, openInvitesOf, companyById, fieldsOf, allFields } from "@/modules/companies/queries";
import { Field, Input, Select, Textarea, Meta, Pill } from "@/ui/prim";
import { PRoom, H, Chip, Label } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/settings";
import { TwoFactor } from "./two-factor";
import { VerificationRoom } from "@/modules/verification/ui/VerificationRoom";
import { NotificationPrefs } from "@/modules/notifications/ui/NotificationPrefs";
import { RecordRoom } from "@/modules/records/ui/RecordRoom";
import { Hero } from "@/modules/accounts/ui/settings/Hero";
import { SettingsRoom, Well } from "@/modules/accounts/ui/settings/SettingsRoom";
import { SettingsTabs, SettingsPanel, type SettingsTab } from "@/modules/accounts/ui/settings/SettingsTabs";

export const metadata = { title: "Settings" };

const TZ = ["Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Lisbon", "Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "America/New_York", "America/Los_Angeles", "UTC"];
const RULE: Record<string, string> = { anyone: "Anyone", worked_with: "Worked with", nobody: "Nobody" };
const row = "rounded-[14px] bg-sunk px-4 py-3";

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
  const tabs: SettingsTab[] = [
    { id: "account", label: "Account", sections: ["account"], note: "Name, preferences, email" },
    { id: "security", label: "Sign-in and devices", sections: ["security", "sessions"], note: "Password, second factor, sessions" },
    { id: "verification", label: "Verification", sections: ["verification"], note: "Identity and licences" },
    { id: "company", label: company ? "Company and people" : "Companies", sections: ["companies", "company", "people"], note: company ? "Profile, fields, roles, invitations" : "The companies you belong to" },
    ...(company ? [{ id: "record", label: "Record", sections: ["record"], note: "What your public page shows" }] : []),
    { id: "notifications", label: "Notifications", sections: ["notifications"], note: "Email, digest or off" },
    { id: "privacy", label: "Privacy and data", sections: ["privacy", "data"], note: "Who may write, export, close" },
  ];

  return (
    <div className="grid gap-6 pt-2">
      <Hero name={me.name} email={me.email} verified={!!me.verified_at}
        company={company ? { name: company.name, handle: company.handle, role: actor.role } : null}
        facts={[
          { href: "#security", figure: me.totp_enabled_at ? "On" : "Off", label: "second factor" },
          { href: "#sessions", figure: sessions.length, label: sessions.length === 1 ? "device signed in" : "devices signed in" },
          { href: company ? "#people" : "#companies", figure: company ? members.length : "—", label: "people on the company" },
          { href: "#privacy", figure: RULE[me.contact_rule] ?? me.contact_rule, label: held > 0 ? `may write to you · ${held} held` : "may write to you" },
        ]}
      />

      {terms.mustReaccept && terms.current && (
        <PRoom tone="hue" hue={{ solid: "var(--color-delivered)", room: "var(--color-delivered-room)", deep: "var(--color-delivered-deep)" }} className="grid gap-3">
          <H level={3}>The terms changed</H>
          <p className="text-[14px]">Version {terms.current.version} is a material change. Accept it to keep acting; reading needs nothing.</p>
          <ActForm action={A.acceptTermsAction} submit={`Accept version ${terms.current.version}`}><input type="hidden" name="termsVersionId" value={terms.current.id} /></ActForm>
        </PRoom>
      )}

      <SettingsTabs tabs={tabs}>
      <SettingsPanel tab="account">
      <SettingsRoom id="account" title="Account" sub="Your own name and how dates, times and money are shown to you.">
        <ActForm action={A.profileAction} submit="Save profile" tone="dark" className="grid gap-4">
          <Field label="Your name"><Input name="name" defaultValue={me.name ?? ""} maxLength={120} /></Field>
          <Field label="Headline"><Input name="headline" defaultValue={me.headline ?? ""} maxLength={160} /></Field>
          <Field label="Personal profile" hint="Shown alongside the company record when you choose to attach it."><Textarea name="bio" defaultValue={me.bio ?? ""} maxLength={2000} /></Field>
        </ActForm>
        <Well label="Preferences">
          <ActForm action={A.settingsAction} submit="Save preferences" tone="dark" className="grid md:grid-cols-3 gap-4">
            <Field label="Timezone"><Select name="timezone" defaultValue={me.timezone}>{TZ.map((z) => <option key={z}>{z}</option>)}</Select></Field>
            <Field label="Currency" hint="The default for what you post and plan. Every figure on a screen stays in its job's own currency; nothing is converted."><Select name="currency" defaultValue={me.currency}>{["GBP", "EUR", "USD", "USDC"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Date format"><Select name="dateFormat" defaultValue={me.date_format}>{["dd MMM yyyy", "yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
          </ActForm>
        </Well>
        <Well label={<>Email · {me.email}{me.email_pending && <> · changing to {me.email_pending}</>}</>}>
          {me.email_pending ? (
            <ActForm action={A.confirmEmailAction} submit="Confirm new address" tone="dark" className="grid gap-3 max-w-[320px]"><Field label="Code sent to the new address"><Input name="code" inputMode="numeric" maxLength={6} /></Field></ActForm>
          ) : (
            <ActForm action={A.emailAction} submit="Change email" tone="quiet" className="grid md:grid-cols-2 gap-3">
              <Field label="New email"><Input name="email" type="email" /></Field>
              <Field label="Your password"><Input name="password" type="password" autoComplete="current-password" /></Field>
            </ActForm>
          )}
        </Well>
      </SettingsRoom>
      </SettingsPanel>

      <SettingsPanel tab="security">
      <SettingsRoom id="security" title="Security" sub={me.totp_enabled_at ? "Your password, and the second factor that is on." : "Your password, and a second factor from an authenticator app."}>
        <ActForm action={A.passwordAction} submit="Change password" tone="dark" className="grid md:grid-cols-2 gap-3">
          <Field label="Current password"><Input name="current" type="password" autoComplete="current-password" /></Field>
          <Field label="New password" hint="At least 12 characters. Every other device is signed out."><Input name="next" type="password" minLength={12} autoComplete="new-password" /></Field>
        </ActForm>
        <Well><TwoFactor enabled={!!me.totp_enabled_at} /></Well>
      </SettingsRoom>

      <SettingsRoom id="sessions" title="Sessions and devices" sub="Every place you are signed in now. End any of them from here.">
        <div className="grid gap-2">
          {sessions.map((s) => (
            <div key={s.id} className={`${row} flex items-center justify-between gap-3 flex-wrap`}>
              <div className="text-[13.5px] min-w-0">
                <div className="font-semibold">{s.device_label}{s.current && <Pill className="ml-2">this device</Pill>}</div>
                <div className="text-ink-3 text-[12px]">began {fmtDateTime(s.created_at, actor.settings)}{s.country && ` · ${s.country}`} · last seen {fmtDateTime(s.last_seen_at, actor.settings)}</div>
              </div>
              <ActForm action={A.endSessionAction} submit={s.current ? "Sign out" : "End"} tone="line" follow={s.current}><input type="hidden" name="sessionId" value={s.id} /></ActForm>
            </div>
          ))}
        </div>
        {sessions.length > 1 && <ActForm action={A.endOthersAction} submit="Sign every other device out" tone="quiet" follow={false}><span /></ActForm>}
      </SettingsRoom>
      </SettingsPanel>
      <SettingsPanel tab="verification"><VerificationRoom actor={actor} timezone={actor.settings} /></SettingsPanel>

      

      <SettingsPanel tab="company">
      <SettingsRoom id="companies" title="Companies" sub={companies.length > 1 ? `You are on ${companies.length} companies. Everything you do acts as the one marked here.` : "The companies you belong to. Everything you do acts as the one marked here."}>
        {companies.length === 0 ? <p className="text-[13.5px] text-ink-2">You are not on a company yet. An invitation from a colleague adds you to theirs.</p> : (
          <div className="grid gap-2 md:grid-cols-2">
            {companies.map((c) => (
              <div key={c.id} className={`${row} flex items-center justify-between gap-3 flex-wrap`} style={c.id === actor.companyId ? { boxShadow: "inset 4px 0 0 var(--color-brand)" } : undefined}>
                <div className="grid min-w-0 text-[13.5px]"><span className="font-semibold truncate">{c.name}</span><span className="text-[12px] text-ink-3">@{c.handle} · {c.role}{c.state !== "active" ? ` · ${c.state}` : ""}</span></div>
                {c.id === actor.companyId ? <Chip tone="brand" className="min-h-7">Acting as</Chip> : (
                  <ActForm action={A.switchCompanyAction} submit={`Act as ${c.name}`} tone="line"><input type="hidden" name="companyId" value={c.id} /></ActForm>
                )}
              </div>
            ))}
          </div>
        )}
      </SettingsRoom>

      {company && (
        <SettingsRoom id="company" title={`Company · @${company.handle}`} sub="What the record says about the company, where it is found, and its address.">
          <Well label="Links">
            {links.length === 0 ? <p className="text-[13px] text-ink-3">None yet. A company link shows on the record; a personal one stays on your profile.</p> : (
              <ul className="grid gap-1 text-[13px]">{links.map((l) => <li key={l.id} className="flex items-center gap-2 flex-wrap"><Pill>{l.kind}</Pill><a className="underline break-all" href={l.url} rel="noopener noreferrer">{l.url}</a>{l.person_id && <span className="text-ink-3">· yours</span>}
                {(l.person_id === actor.personId || (l.company_id && canEdit.ok)) && <ActForm action={A.socialRemoveAction} submit="Remove" tone="line" follow={false} className="inline-block"><input type="hidden" name="id" value={l.id} /></ActForm>}</li>)}</ul>
            )}
            <ActForm action={A.socialAddAction} submit="Add link" tone="line" follow={false} className="flex gap-2 items-end flex-wrap">
              <Field label="Kind"><Select name="kind" defaultValue="website">{["website", "linkedin", "x", "github", "other"].map((k) => <option key={k} value={k}>{k}</option>)}</Select></Field>
              <Field label="Link (https://…)"><Input name="url" type="url" required maxLength={500} placeholder="https://" /></Field>
              {canEdit.ok && <label className="flex items-center gap-2 text-[13px] pb-3"><input type="checkbox" name="onCompany" defaultChecked /> On the company</label>}
            </ActForm>
          </Well>
          {canEdit.ok ? (
            <>
              <ActForm action={A.companyAction} submit="Save company" tone="dark" className="grid md:grid-cols-2 gap-4">
                <Field label="Name"><Input name="name" defaultValue={company.name} maxLength={120} /></Field>
                <Field label="Trade"><Input name="trade" defaultValue={company.trade ?? ""} maxLength={120} /></Field>
                <Field label="Location"><Input name="location" defaultValue={company.location ?? ""} maxLength={120} /></Field>
                <Field label="Size"><Select name="size" defaultValue={company.size ?? ""}><option value="">—</option>{["1", "2-10", "11-50", "51-200", "201+"].map((s) => <option key={s}>{s}</option>)}</Select></Field>
                <div className="md:col-span-2"><Field label="Description"><Textarea name="description" defaultValue={company.description ?? ""} maxLength={4000} /></Field></div>
                <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="inDirectory" defaultChecked={company.in_directory} /> Appear in the public directory and search</label>
              </ActForm>
              <Well>
                <ActForm action={A.fieldsAction} submit="Save fields" tone="dark">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div><Meta>Fields you have worked in</Meta><div className="grid gap-1 mt-2">{catalogue.map((f) => <label key={f.id} className="text-[13px] flex gap-2"><input type="checkbox" name="worked" value={f.id} defaultChecked={fields.worked.includes(f.id)} />{f.name}</label>)}</div></div>
                    <div><Meta>Fields you want to be found for</Meta><div className="grid gap-1 mt-2">{catalogue.map((f) => <label key={f.id} className="text-[13px] flex gap-2"><input type="checkbox" name="wanted" value={f.id} defaultChecked={fields.wanted.includes(f.id)} />{f.name}</label>)}</div></div>
                  </div>
                </ActForm>
              </Well>
              <ActForm action={A.handleAction} submit="Change address" tone="quiet" className="max-w-[360px]">
                <Field label="Handle (your record's web address)" hint="The old handle keeps redirecting here."><Input name="handle" defaultValue={company.handle} pattern="[a-z0-9][a-z0-9-]{1,28}[a-z0-9]" /></Field>
              </ActForm>
            </>
          ) : <p className="text-[13px] text-ink-3">{canEdit.why}</p>}
        </SettingsRoom>
      )}
      {company && (
        <SettingsRoom id="people" title="People on this account" sub={`${members.length} ${members.length === 1 ? "person" : "people"}${invites.length ? `, ${invites.length} invitation${invites.length === 1 ? "" : "s"} open` : ""}. An owner can do anything, a manager can post, accept and message, a viewer reads.`}>
          <div className="grid gap-2">
            {members.map((m) => (
              <div key={m.id} className={`${row} flex items-center justify-between gap-3 flex-wrap`}>
                <div className="text-[13.5px] min-w-0"><span className="font-semibold">{m.name ?? m.email}</span> {m.name && <span className="text-ink-3 break-all">{m.email}</span>} <Pill className="ml-1">{m.role}</Pill></div>
                {canManage.ok && (
                  <div className="flex gap-2 flex-wrap">
                    {!(m.person_id === actor.personId && m.role === "owner" && members.filter((x) => x.role === "owner").length === 1) && <ActForm action={A.roleAction} submit={m.person_id === actor.personId ? "Change my role" : "Set role"} tone="line" className="flex items-center gap-2">
                      <input type="hidden" name="personId" value={m.person_id} />
                      <Select name="role" aria-label="Role" defaultValue={m.role} className="w-auto py-1.5 bg-surface">{["owner", "manager", "viewer"].map((r) => <option key={r}>{r}</option>)}</Select>
                    </ActForm>}
                    {m.person_id !== actor.personId && <ActForm action={A.transferAction} submit="Hand ownership over" tone="line"><input type="hidden" name="personId" value={m.person_id} /></ActForm>}
                    {m.person_id !== actor.personId && <ActForm action={A.removeMemberAction} submit="Remove" tone="line"><input type="hidden" name="personId" value={m.person_id} /></ActForm>}
                  </div>
                )}
              </div>
            ))}
          </div>
          {canManage.ok ? (
            <Well label="Invitations">
              <ActForm action={A.inviteAction} submit="Invite" tone="dark" className="grid md:grid-cols-[1fr_200px] gap-3">
                <Field label="Colleague's email"><Input name="email" type="email" required /></Field>
                <Field label="Role"><Select name="role" aria-label="Role" defaultValue="manager"><option value="owner">owner · anything</option><option value="manager">manager · post, accept, message</option><option value="viewer">viewer · read only</option></Select></Field>
              </ActForm>
              {invites.length > 0 && <div className="grid gap-2">{invites.map((i) => (
                <div key={i.id} className={`${row} flex items-center justify-between gap-3 flex-wrap text-[13px]`}><span className="min-w-0 break-all">{i.email} · {i.role} · until {fmtDate(i.expires_at, actor.settings)}</span><ActForm action={A.withdrawInviteAction} submit="Withdraw" tone="line"><input type="hidden" name="inviteId" value={i.id} /></ActForm></div>
              ))}</div>}
            </Well>
          ) : <p className="text-[13px] text-ink-3">{canManage.why}</p>}
        </SettingsRoom>
      )}
      </SettingsPanel>
      {company && <SettingsPanel tab="record"><RecordRoom actor={actor} /></SettingsPanel>}

      <SettingsPanel tab="notifications"><NotificationPrefs personId={actor.personId} /></SettingsPanel>

      <SettingsPanel tab="privacy">
      <SettingsRoom id="privacy" title="Privacy" sub="Who may reach you, and what is measured. Both are enforced, not just shown.">
        <div className="grid gap-3 md:grid-cols-2 items-start">
          <Well label="Who may reach you">
            <ActForm action={A.settingsAction} submit="Save" tone="dark">
              <Field label="Who may write to you" hint={held > 0 ? `Enforced when a message is sent: ${held} message${held === 1 ? " is" : "s are"} held under this rule right now; they arrive if you open up.` : "Enforced when a message is sent, not just shown."}>
                <Select name="contactRule" defaultValue={me.contact_rule}><option value="anyone">Anyone</option><option value="worked_with">Companies I have worked with</option><option value="nobody">Nobody</option></Select>
              </Field>
            </ActForm>
          </Well>
          <Well label="Measurement">
            <ActForm action={A.consentAction} submit="Save" tone="quiet">
              <input type="hidden" name="key" value="analytics" />
              <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="allowed" defaultChecked={!!me.consents.analytics} /> Allow non-essential analytics</label>
            </ActForm>
          </Well>
        </div>
      </SettingsRoom>

      <SettingsRoom id="data" title="Your data" sub="Take everything with you, or close the account.">
        <Well label="Export">
          <p className="text-[13.5px] text-ink-2">Everything the platform holds about you as a person, as one file: your account, settings, sessions, notifications, messages and vouches. Jobs, offers and other company rows stay with the company. {exp && `Last export: ${exp.state}${exp.done_at ? ` on ${fmtDate(exp.done_at, actor.settings)}` : ""}.`}</p>
          <div className="flex items-center gap-3 flex-wrap">
            <ActForm action={A.exportAction} submit="Build my export" tone="quiet" follow={false}><span /></ActForm>
            {exp?.state === "done" && exp.file_id && <a className="underline text-[13px]" href={`/f/${exp.file_id}`}>Download the last one</a>}
          </div>
        </Well>
        <div className="rounded-[20px] p-4 md:p-5 grid gap-3" style={{ background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>
          <Label tone="var(--color-disputed-deep)">Close the account</Label>
          {del ? (
            <div className="text-[13.5px]">Closing on {fmtDate(del.scheduled_for, actor.settings)}.<ActForm action={A.cancelDeleteAction} submit="Cancel" tone="line" follow={false}><span /></ActForm></div>
          ) : (
            <ActForm action={A.deleteAction} submit="Close my account" tone="line" className="grid md:grid-cols-2 gap-3 max-w-[620px]">
              <p className="md:col-span-2 text-[13px]">What is removed: your email, name, profile, password, second factor, sessions, notifications and links. What is kept, under the terms: completed work on company records, the messages and posts you wrote (unsigned), support tickets, identity checks and their files, and the record of what you agreed to. Seven days&apos; grace.</p>
              <Field label="Your password"><Input name="password" type="password" /></Field>
              <Field label={'Type "delete my account"'}><Input name="confirm" /></Field>
            </ActForm>
          )}
        </div>
      </SettingsRoom>
      </SettingsPanel>
      </SettingsTabs>
    </div>
  );
}
