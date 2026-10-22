import { fmtDate, fmtDateTime } from "@/core/when";
import { redirect } from "next/navigation";
import { viewer, countryName } from "@/core/session";
import { allowed } from "@/core/authz";
import { heldForMe } from "@/modules/messages/queries";
import { sessionPage, sessionsFor, settingsFor, companiesOf, termsStatus, exportStatus, deletionStatus, socialLinksOf, recoveryCodesLeft, loginLinksOf, socialCardOf } from "@/modules/accounts/queries";
import { membersOf, openInvitesOf, companyById, fieldsOf, allFields } from "@/modules/companies/queries";
import { Field, Input, Select, Textarea, Meta, Pill } from "@/ui/prim";
import { PasswordField } from "@/ui/PasswordField";
import { PRoom, H, Chip, Label } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/settings";
import { TwoFactor } from "./two-factor";
import { ConnectedLogins } from "./connected-logins";
import { offeredProviders } from "@/core/ports/login";
import { loginSays } from "@/modules/accounts/login-words";
import { VerificationRoom } from "@/modules/verification/ui/VerificationRoom";
import { NotificationPrefs } from "@/modules/notifications/ui/NotificationPrefs";
import { RecordRoom } from "@/modules/records/ui/RecordRoom";
import { Hero } from "@/modules/accounts/ui/settings/Hero";
import { SettingsRoom, Well } from "@/modules/accounts/ui/settings/SettingsRoom";
import { PeopleRoom } from "@/modules/accounts/ui/settings/PeopleRoom";
import { DataRoom } from "@/modules/accounts/ui/settings/DataRoom";
import { CardsRoom } from "@/modules/accounts/ui/settings/CardsRoom";
import { PreferencesRoom } from "@/modules/accounts/ui/settings/PreferencesRoom";
import { prefsOf } from "@/modules/notifications/queries";
import { PROVIDER_LABEL } from "@/core/ports/login";
import { TrustRoom } from "@/modules/records/ui/TrustRoom";
import { recordFor, liveComponents } from "@/modules/records/queries";
import { closingPlanFor } from "@/modules/accounts/closing";
import { SettingsTabs, SettingsPanel, type SettingsTab } from "@/modules/accounts/ui/settings/SettingsTabs";
import { CURRENCIES } from "@/core/money";
import { DATE_FORMATS } from "@/core/when";
import { readParams, num } from "@/core/params";

export const metadata = { title: "Settings" };

const TZ = ["Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Lisbon", "Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "America/New_York", "America/Los_Angeles", "UTC"];
const RULE: Record<string, string> = { anyone: "Anyone", worked_with: "Worked with", nobody: "Nobody" };
const row = "rounded-[14px] bg-sunk px-4 py-3";

const SESSIONS_PAGE = 10; // every live session is listed, a page at a time, each with its own End (27 P-4)

export default async function Settings({ searchParams }: { searchParams: Promise<{ sessions?: string; login?: string; provider?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/settings");
  const [me, sessions, companies, terms, exp, del, links, logins, social] = await Promise.all([
    settingsFor(actor.personId), sessionsFor(actor.personId, actor.sessionId), companiesOf(actor.personId), termsStatus(actor.personId), exportStatus(actor.personId), deletionStatus(actor.personId), socialLinksOf(actor.companyId, actor.personId), loginLinksOf(actor.personId), socialCardOf(actor.personId),
  ]);
  const company = actor.companyId ? await companyById(actor.companyId) : null;
  // the Trust Score tab reads the company's own record, so it says exactly what the record says
  const own = company ? await recordFor(company.handle, actor) : null;
  const live = own && !(own.score?.components as { identity?: unknown } | null | undefined)?.identity ? await liveComponents(company!.id) : undefined;
  const sess = sessionPage(sessions, num(sp.sessions), SESSIONS_PAGE);
  const closing = await closingPlanFor(actor.personId);
  const [members, invites, fields, catalogue] = actor.companyId ? await Promise.all([membersOf(actor.companyId), openInvitesOf(actor.companyId), fieldsOf(actor.companyId), allFields()]) : [[], [], { worked: [], wanted: [] }, []];
  const held = actor.companyId ? await heldForMe(actor.companyId) : 0;
  const canEdit = allowed(actor, "company.edit", null);
  const solo = company?.kind === "individual"; // "Just me": the account is the person, so no owner, no company, no head count
  const canManage = allowed(actor, "company.manage_members", null);
  const notices = await prefsOf(actor.personId);
  const tabs: SettingsTab[] = [
    { id: "preferences", label: "Your preferences", sections: ["preferences"], note: "Every choice, in one list" },
    { id: "account", label: "Account", sections: ["account"], note: "Name, preferences, email" },
    { id: "cards", label: "Your cards", sections: ["cards"], note: social?.posted_at ? "Work and social · posted" : "Work and social" },
    ...(own?.score ? [{ id: "trust", label: "Trust Score", sections: ["trust"], note: `${own.score.value} out of 100 · how it is made` }] : []),
    { id: "security", label: "Sign-in and devices", sections: ["security", "sessions"], note: "Password, second factor, sessions" },
    { id: "verification", label: "Verification", sections: ["verification"], note: "Identity and licences" },
    { id: "company", label: solo ? "Your details" : company ? "Company and people" : "Companies", sections: ["companies", "company", "people"], note: solo ? "Description, location, fields, links" : company ? "Profile, fields, roles, invitations" : "The companies you belong to" },
    ...(company ? [{ id: "record", label: "Record", sections: ["record"], note: "What your public page shows" }] : []),
    { id: "notifications", label: "Notifications", sections: ["notifications"], note: "Email, digest or off" },
    { id: "privacy", label: "Privacy and data", sections: ["privacy", "data"], note: "Who may write, export, close" },
  ];

  return (
    <div className="grid gap-6 pt-2">
      <Hero name={me.name} email={me.email} verified={!!me.verified_at}
        company={company ? { name: company.name, handle: company.handle, role: solo ? null : actor.role } : null}
        facts={[
          { href: "#security", figure: me.totp_enabled_at ? "On" : "Off", label: "second factor" },
          { href: "#sessions", figure: sessions.length, label: sessions.length === 1 ? "device signed in" : "devices signed in" },
          solo && members.length === 1 ? { href: "#people", figure: "Just you", label: "on this account" } : { href: company ? "#people" : "#companies", figure: company ? members.length : "—", label: members.length === 1 ? "person on the company" : "people on the company" },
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
      <SettingsPanel tab="preferences">
        <PreferencesRoom me={me} notices={notices} card={social}
          company={company ? { name: company.name, in_directory: company.in_directory, score_audience: company.score_audience, score_detail: company.score_detail, personal_profile_attached: company.personal_profile_attached } : null}
          map={own?.map ?? null} showViewers={!!own?.views} logins={logins.map((l) => PROVIDER_LABEL[l.provider as keyof typeof PROVIDER_LABEL] ?? l.provider)} />
      </SettingsPanel>

      <SettingsPanel tab="account">
      <SettingsRoom id="account" title="Account" sub="Your own name and how dates, times and money are shown to you.">
        <ActForm action={A.profileAction} submit="Save profile" keep tone="dark" className="grid gap-4">
          <Field label="Your name"><Input name="name" defaultValue={me.name ?? ""} maxLength={120} /></Field>
          <Field label="Headline"><Input name="headline" defaultValue={me.headline ?? ""} maxLength={160} /></Field>
          <div className="grid md:grid-cols-3 gap-4">
            <Field label="Username (@tag)"><Input name="handle" defaultValue={me.handle ?? ""} pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]" placeholder="e.g. ada-okafor" /></Field>
            <Field label="Country"><Input name="country" defaultValue={me.country ?? ""} maxLength={120} placeholder="e.g. United Kingdom" /></Field>
            <Field label="Contract law" hint="Jurisdiction for contracts"><Input name="contractLaw" defaultValue={me.contract_law ?? ""} maxLength={120} placeholder="e.g. English law" /></Field>
          </div>
          <Field label="Personal profile" hint="Shown alongside the company record when you choose to attach it."><Textarea name="bio" defaultValue={me.bio ?? ""} maxLength={2000} /></Field>
        </ActForm>
        <Well label="Preferences">
          <ActForm action={A.settingsAction} submit="Save preferences" keep tone="dark" className="grid md:grid-cols-3 gap-4">
            <Field label="Timezone"><Select name="timezone" defaultValue={me.timezone}>{TZ.map((z) => <option key={z}>{z}</option>)}</Select></Field>
            <Field label="Currency" hint="What you post and plan in, and what every figure in another currency is also said in, about, at the day's ECB rate (£8,500 ≈ $11.3k). Money held and paid stays in its job's own currency."><Select name="currency" defaultValue={me.currency}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Date format"><Select name="dateFormat" defaultValue={me.date_format}>{DATE_FORMATS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          </ActForm>
        </Well>
        <Well label={<>Email · <span className="normal-case tracking-normal">{me.email}{me.email_pending && <> · changing to {me.email_pending}</>}</span></>}>{/* an address is never uppercased (26 V-41) */}
          {me.email_pending ? (
            <div className="grid gap-3">
              <ActForm action={A.confirmEmailAction} submit="Confirm new address" tone="dark" className="grid gap-3 max-w-[320px]"><Field label="Code sent to the new address"><Input name="code" inputMode="numeric" maxLength={6} /></Field></ActForm>
              {/* no code, or the new address typed wrong: send it again, or drop the change and start over (design/22 A6) */}
              <div className="flex items-start gap-2 flex-wrap text-[13px]">
                <ActForm action={A.resendEmailChangeAction} submit="Send the code again" tone="line" follow={false} className="[&>div]:mt-0"><span /></ActForm>
                <ActForm action={A.cancelEmailChangeAction} submit="Cancel the change" tone="line" follow={false} className="[&>div]:mt-0"><span /></ActForm>
              </div>
            </div>
          ) : (
            <ActForm action={A.emailAction} submit="Change email" tone="dark" className="grid md:grid-cols-2 gap-3">
              <Field label="New email"><Input name="email" type="email" /></Field>
              <Field label="Your password"><Input name="password" type="password" autoComplete="current-password" /></Field>
            </ActForm>
          )}
        </Well>
      </SettingsRoom>
      </SettingsPanel>

      <SettingsPanel tab="cards">
        <CardsRoom me={{ name: me.name, headline: me.headline, bio: me.bio }} role={company && !solo ? actor.role : null} card={social} tz={me.timezone} />
      </SettingsPanel>

      {own?.score && (
        <SettingsPanel tab="trust">
          <TrustRoom r={own} live={live} tz={me.timezone} canEdit={canEdit.ok} />
        </SettingsPanel>
      )}

      <SettingsPanel tab="security">
      <SettingsRoom id="security" title="Security" sub={me.totp_enabled_at ? "Your password, and the second factor that is on." : "Your password, and a second factor from an authenticator app."}>
        {me.has_password && <ActForm action={A.passwordAction} submit="Change password" tone="dark" className="grid md:grid-cols-2 gap-3">
          <PasswordField label="Current password" name="current" autoComplete="current-password" />
          <PasswordField label="New password" hint="At least 12 characters. Every other device is signed out." name="next" minLength={12} autoComplete="new-password" />
        </ActForm>}
        {(offeredProviders().length > 0 || logins.length > 0) && <Well><ConnectedLogins offered={offeredProviders()} links={logins} hasPassword={me.has_password} note={loginSays(sp.login, sp.provider ?? "")} fmt={actor.settings} /></Well>}
        <Well><TwoFactor enabled={!!me.totp_enabled_at} codesLeft={me.totp_enabled_at ? await recoveryCodesLeft(actor.personId) : 0} /></Well>
      </SettingsRoom>

      <SettingsRoom id="sessions" title="Sessions and devices" sub="Every place you are signed in now. End any of them from here.">
        {/* this device first, then the rest by last seen, a page at a time: every session can be seen and ended alone (27 P-4) */}
        <div className="grid gap-2">
          {/* said once, not on every row: a host that is told no address or country cannot name a place (26 C-16) */}
          {sessions.length > 0 && !sessions.some((x) => x.network || x.country) && <p className="text-[12.5px] text-ink-2">This host is not told where a sign-in comes from (no network or country reaches it), so each session shows its device and its times.</p>}
          {sess.rows.map((s) => (
            <div key={s.id} className={`${row} flex items-center justify-between gap-3 flex-wrap`}>
              <div className="text-[13.5px] min-w-0">
                {/* where it began: the coarse network and the CDN's country, whichever the host could tell (SPEC §Settings · 3) */}
                <div className="font-semibold">{[s.device_label || "A browser", s.network, countryName(s.country)].filter(Boolean).join(" · ")}{!s.network && !s.country && sessions.some((x) => x.network || x.country) && <span className="font-normal text-ink-3"> · place not recorded</span>}{s.current && <Pill className="ml-2">this device</Pill>}</div>
                <div className="text-ink-3 text-[12px]">began {fmtDateTime(s.created_at, actor.settings)} · last seen {fmtDateTime(s.last_seen_at, actor.settings)}</div>
              </div>
              <ActForm action={A.endSessionAction} submit={s.current ? "Sign out" : "End"} tone="line" follow={s.current}><input type="hidden" name="sessionId" value={s.id} /></ActForm>
            </div>
          ))}
          {sess.pages > 1 && (
            <nav aria-label="Pages of sessions" className="flex items-center gap-3 flex-wrap text-[13px]">
              <span className="text-ink-2">Sessions {sess.from}–{sess.to} of {sess.total}</span>
              {sess.page > 1 && <a className="underline font-semibold" href={`/settings?sessions=${sess.page - 1}#sessions`}>Newer</a>}
              {sess.page < sess.pages && <a className="underline font-semibold" href={`/settings?sessions=${sess.page + 1}#sessions`}>Older</a>}
            </nav>
          )}
        </div>
        {sessions.length > 1 && <ActForm action={A.endOthersAction} submit="Sign every other device out" tone="quiet" follow={false}><span /></ActForm>}
        {/* the country is looked up from the sign-in's address when the host sends none (core/geo.ts); DB-IP's licence asks for this link */}
        {sessions.some((x) => x.country) && <p className="text-[11.5px] text-ink-2">Countries are worked out from where each sign-in came from; the address itself is not kept. <a href="https://db-ip.com" className="underline">IP Geolocation by DB-IP</a></p>}
      </SettingsRoom>
      </SettingsPanel>
      <SettingsPanel tab="verification"><VerificationRoom actor={actor} timezone={actor.settings} /></SettingsPanel>

      

      <SettingsPanel tab="company">
      <SettingsRoom id="companies" title="Companies" sub={companies.length > 1 ? `You are on ${companies.length} companies. Everything you do acts as the one marked here.` : "The companies you belong to. Everything you do acts as the one marked here."}>
        {companies.length === 0 ? <p className="text-[13.5px] text-ink-2">You are not on a company yet. An invitation from a colleague adds you to theirs.</p> : (
          <div className="grid gap-2 md:grid-cols-2">
            {companies.map((c) => (
              <div key={c.id} className={`${row} flex items-center justify-between gap-3 flex-wrap`} style={c.id === actor.companyId ? { boxShadow: "inset 4px 0 0 var(--color-brand)" } : undefined}>
                <div className="grid min-w-0 text-[13.5px]"><span className="font-semibold truncate">{c.name}</span><span className="text-[12px] text-ink-3">@{c.handle}{c.kind === "individual" ? " · your own account" : ` · ${c.role}`}{c.state !== "active" ? ` · ${c.state}` : ""}</span></div>
                {c.id === actor.companyId ? <Chip tone="brand" className="min-h-7">Acting as</Chip> : c.state !== "active" && c.state !== "restricted" ? null /* nothing is done as a suspended, removed or closed one (24 A-1) */ : (
                  <ActForm action={A.switchCompanyAction} submit={`Act as ${c.name}`} tone="line"><input type="hidden" name="companyId" value={c.id} /></ActForm>
                )}
              </div>
            ))}
          </div>
        )}
      </SettingsRoom>

      {company && (
        <SettingsRoom id="company" title={solo ? `Your details · @${company.handle}` : `Company · @${company.handle}`} sub={solo ? "What your record says about you, where you are found, and its address." : "What the record says about the company, where it is found, and its address."}>
          <Well label="Links">
            {links.length === 0 ? <p className="text-[13px] text-ink-3">None yet. A company link shows on the record; a personal one stays on your profile.</p> : (
              <ul className="grid gap-1 text-[13px]">{links.map((l) => <li key={l.id} className="flex items-center gap-2 flex-wrap"><Pill>{l.kind}</Pill><a className="underline break-all" href={l.url} rel="noopener noreferrer">{l.url}</a>{l.person_id && <span className="text-ink-3">· yours</span>}
                {(l.person_id === actor.personId || (l.company_id && canEdit.ok)) && <ActForm action={A.socialRemoveAction} submit="Remove" tone="line" follow={false} className="inline-block"><input type="hidden" name="id" value={l.id} /></ActForm>}</li>)}</ul>
            )}
            <ActForm action={A.socialAddAction} submit="Add link" tone="line" follow={false} className="flex gap-2 items-end flex-wrap">
              <Field label="Kind"><Select name="kind" defaultValue="website">{["website", "linkedin", "x", "github", "other"].map((k) => <option key={k} value={k}>{k}</option>)}</Select></Field>
              <Field label="Link (https://…)"><Input name="url" type="url" required maxLength={500} placeholder="https://" /></Field>
              {canEdit.ok && <label className="flex items-center gap-2 text-[13px] pb-3"><input type="checkbox" name="onCompany" defaultChecked /> {solo ? "On your record" : "On the company"}</label>}
            </ActForm>
          </Well>
          {canEdit.ok ? (
            <>
              <ActForm action={A.companyAction} submit={solo ? "Save your details" : "Save company"} keep tone="dark" className="grid md:grid-cols-2 gap-4">
                <Field label={solo ? "Name on your record" : "Name"}><Input name="name" defaultValue={company.name} maxLength={120} /></Field>
                <Field label="Trade"><Input name="trade" defaultValue={company.trade ?? ""} maxLength={120} /></Field>
                <Field label="Location"><Input name="location" defaultValue={company.location ?? ""} maxLength={120} /></Field>
                <Field label="Size"><Select name="size" defaultValue={company.size ?? ""}><option value="">—</option>{["1", "2-10", "11-50", "51-200", "201+"].map((s) => <option key={s}>{s}</option>)}</Select></Field>
                <Field label="Registered jurisdiction"><Input name="registeredIn" defaultValue={company.registered_in ?? ""} maxLength={120} placeholder="e.g. United Kingdom" /></Field>
                <Field label="Registration number"><Input name="registrationNumber" defaultValue={company.registration_number ?? ""} maxLength={120} placeholder="e.g. 12345678" /></Field>
                <div className="md:col-span-2"><Field label="Website"><Input name="website" type="url" defaultValue={company.website ?? ""} maxLength={500} placeholder="https://" /></Field></div>
                <div className="md:col-span-2"><Field label="Description"><Textarea name="description" defaultValue={company.description ?? ""} maxLength={4000} /></Field></div>
                <label className="flex items-start gap-2 text-[13px] md:col-span-2"><input type="checkbox" className="mt-1" name="inDirectory" defaultChecked={company.in_directory} /> Appear in the public directory and search. Unticked, you are not listed or found by search, here or on search engines; your record still opens to anyone you give its address, showing only what Record allows.</label>
              </ActForm>
              <Well>
                <ActForm action={A.fieldsAction} submit="Save fields" keep tone="dark">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div><Meta>Fields you have worked in</Meta><div className="grid gap-1 mt-2">{catalogue.map((f) => <label key={f.id} className="text-[13px] flex gap-2"><input type="checkbox" name="worked" value={f.id} defaultChecked={fields.worked.includes(f.id)} />{f.name}</label>)}</div></div>
                    <div><Meta>Fields you want to be found for</Meta><div className="grid gap-1 mt-2">{catalogue.map((f) => <label key={f.id} className="text-[13px] flex gap-2"><input type="checkbox" name="wanted" value={f.id} defaultChecked={fields.wanted.includes(f.id)} />{f.name}</label>)}</div></div>
                  </div>
                </ActForm>
              </Well>
              <ActForm action={A.handleAction} submit="Change address" tone="quiet" className="max-w-[360px]">
                <Field label="Handle (your record's web address)" hint="The old handle keeps redirecting here."><Input name="handle" defaultValue={company.handle} pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]" /></Field>
              </ActForm>
            </>
          ) : <p className="text-[13px] text-ink-3">{canEdit.why}</p>}
        </SettingsRoom>
      )}
      {company && (
        <PeopleRoom actor={actor} members={members} invites={invites} canManage={canManage} />
      )}
      </SettingsPanel>
      {company && <SettingsPanel tab="record"><RecordRoom actor={actor} /></SettingsPanel>}

      <SettingsPanel tab="notifications"><NotificationPrefs personId={actor.personId} /></SettingsPanel>

      <SettingsPanel tab="privacy">
      <SettingsRoom id="privacy" title="Privacy" sub="Who may reach you, and what is measured. Both are enforced, not just shown.">
        <div className="grid gap-3 md:grid-cols-2 items-start">
          <Well>
            <ActForm action={A.settingsAction} submit="Save" keep tone="dark">
              <Field label="Who may write to you" hint={held > 0 ? `Enforced when a message is sent: ${held} message${held === 1 ? " is" : "s are"} held under this rule right now; they arrive if you open up.` : "Enforced when a message is sent, not just shown."}>
                <Select name="contactRule" defaultValue={me.contact_rule}><option value="anyone">Anyone</option><option value="worked_with">Companies I have worked with</option><option value="nobody">Nobody</option></Select>
              </Field>
            </ActForm>
          </Well>
          <Well label="Measurement">
            <ActForm action={A.consentAction} submit="Save" keep tone="quiet">
              <input type="hidden" name="key" value="analytics" />
              <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="allowed" defaultChecked={!!me.consents.analytics} /> Allow non-essential analytics</label>
            </ActForm>
            {/* the choice is kept now, so the first product mail ever sent goes only to those who said yes */}
            <ActForm action={A.consentAction} submit="Save" keep tone="quiet">
              <input type="hidden" name="key" value="product_mail" />
              <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="allowed" defaultChecked={!!me.consents.product_mail} /> Send me product news by email (rarely; never anything about your work)</label>
            </ActForm>
          </Well>
        </div>
      </SettingsRoom>

      <DataRoom actor={actor} exp={exp} del={del} plan={closing} />
      </SettingsPanel>
      </SettingsTabs>
    </div>
  );
}
