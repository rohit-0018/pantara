import Link from "next/link";
import { OutcomesRoom } from "@/modules/outcomes/ui/OutcomesRoom";
import { Suspense } from "react";
import { fmtDate, fmtDateTime } from "@/core/when";
import { redirect } from "next/navigation";
import { viewer, countryName } from "@/core/session";
import { allowed } from "@/core/authz";
import { heldForMe } from "@/modules/messages/queries";
import { sessionPage, sessionsFor, settingsFor, companiesOf, termsStatus, exportStatus, deletionStatus, socialLinksOf, recoveryCodesLeft, loginLinksOf, socialCardOf, onboardedAt, preferencesOf, browsePlanOf } from "@/modules/accounts/queries";
import { membersOf, openInvitesOf, companyById, fieldsOf, allFields, modelKeyOf, industriesOf } from "@/modules/companies/queries";
import { fieldTree, industryTree } from "@/core/industry-reads";
import { MAX_WORK_FIELDS, MAX_MORE_INDUSTRIES, SCHEME_LABEL } from "@/core/industries";
import { IndustryPicker, FieldPicker } from "@/ui/TaxonomyPickers";
import { Field, Input, Select, Textarea, Pill } from "@/ui/prim";
import { PasswordField } from "@/ui/PasswordField";
import { PRoom, H } from "@/ui/proto";
import { ScoreCard } from "@/ui/ScoreCard";
import { ActForm } from "@/ui/ActForm";
import { InstantForm } from "@/ui/InstantForm";
import { Switch, Choice } from "@/ui/Switch";
import { Icon } from "@/ui/icons";
import { Block } from "@/ui/Skeleton";
import * as A from "@/app/_actions/settings";
import { TwoFactor } from "./two-factor";
import { ConnectedLogins } from "./connected-logins";
import { GoogleSettings } from "@/modules/connectors/ui/GoogleSettings";
import { disconnectGoogleAction } from "@/app/_actions/connectors";
import { correctEmailAction } from "@/app/_actions/auth";
import { googleConnectionOf } from "@/modules/connectors/queries";
import { googlePort } from "@/core/ports/google";
import { telegramPort } from "@/core/ports/telegram";
import { telegramOf } from "@/modules/connectors/telegram-queries";
import { TelegramSettings } from "@/modules/connectors/ui/TelegramSettings";
import { appsOf } from "@/modules/connectors/apps";
import { xConnectionOf } from "@/modules/connectors/x-queries";
import { XSettings } from "@/modules/connectors/ui/XSettings";
import { whatsappOf } from "@/modules/connectors/whatsapp-queries";
import { WhatsAppSettings } from "@/modules/connectors/ui/WhatsAppSettings";
import { AppRow } from "@/modules/connectors/ui/ConnectorsMenu";
import { MemoryRoom, StyleRoom } from "./memory-room";
import { offeredProviders } from "@/core/ports/login";
import { loginSays } from "@/modules/accounts/login-words";
import { VerificationRoom } from "@/modules/verification/ui/VerificationRoom";
import { passed } from "@/modules/verification/queries";
import { NotificationPrefs } from "@/modules/notifications/ui/NotificationPrefs";
import { RecordRoom } from "@/modules/records/ui/RecordRoom";
import { Hero } from "@/modules/accounts/ui/settings/Hero";
import { SettingsRoom, Well, Rows, Row, ROOM, LIST, FOOT } from "@/modules/accounts/ui/settings/SettingsRoom";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { PeopleRoom } from "@/modules/accounts/ui/settings/PeopleRoom";
import { RoutingRoom } from "@/modules/jobs/ui/RoutingRoom";
import { routingOf } from "@/modules/jobs/route-queries";
import { DataRoom } from "@/modules/accounts/ui/settings/DataRoom";
import { CardsRoom } from "@/modules/accounts/ui/settings/CardsRoom";
import { ProfileEditor, ProfileSoon } from "@/modules/accounts/ui/settings/ProfileEditor";
import { profileHref } from "@/modules/records/ui/person/look";
import { PicturePicker } from "@/modules/accounts/ui/settings/PicturePicker";
import { BadgeEditor, type BadgeRow } from "@/modules/accounts/ui/settings/BadgeEditor";
import { planBadgeOf } from "@/modules/premium/queries";
import { BadgePills } from "@/modules/feed/ui/wire/Badges";
import { RaceBadge } from "@/modules/records/ui/record/RaceBadge";
import { PlanBadge } from "@/ui/PlanBadge";
import { PreferencesRoom, noticeSummary } from "@/modules/accounts/ui/settings/PreferencesRoom";
import { DevicePlace } from "@/modules/accounts/ui/settings/DevicePlace";
import { OverviewRoom, TILE_HUE, type OverviewTile } from "@/modules/accounts/ui/settings/OverviewRoom";
import { setupSteps, initialsOf } from "@/modules/accounts/setup";
import { prefsOf } from "@/modules/notifications/queries";
import { PROVIDER_LABEL } from "@/core/ports/login";
import { TrustRoom } from "@/modules/records/ui/TrustRoom";
import { recordFor, liveComponents } from "@/modules/records/queries";
import { closingPlanFor } from "@/modules/accounts/closing";
import { SettingsTabs, SettingsPanel, type SettingsTab } from "@/modules/accounts/ui/settings/SettingsTabs";
import { audienceWords } from "@/core/visibility";
import { CURRENCIES, currencyLabel } from "@/core/money";
import { CONTRACT_LAWS } from "@/modules/accounts/schema";
import { DATE_FORMATS, dateFormatLabel, zoneGroups, zoneLabel } from "@/core/when";
import { stateWord } from "@/ui/labels";
import { Tick } from "@/modules/accounts/ui/onboarding/Tick";
import { countryNames } from "@/core/countries";
import { readParams, num } from "@/core/params";

export const metadata = { title: "Settings" };

const RULE: Record<string, string> = { anyone: "Anyone", worked_with: "Worked with", nobody: "Nobody" };
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
/** The kinds of link, in words; the stored kind stays the value (a lowercase "linkedin" read as a code, 2026-10-23). */
const LINK_KIND: Record<string, string> = { website: "Website", linkedin: "LinkedIn", x: "X", github: "GitHub", other: "Other" };
/** Head counts in words; the stored band stays the value ("2-10" and a dash as an option read as codes). */
const SIZES = [["1", "Just one person"], ["2-10", "2 to 10 people"], ["11-50", "11 to 50 people"], ["51-200", "51 to 200 people"], ["201+", "More than 200 people"]] as const;
/** A phone or a computer, from the device label the session kept ("Safari on iPhone"). */
const deviceIcon = (label: string | null) => (/iphone|android|ipad|mobile/i.test(label ?? "") ? "phone" : "laptop");

const SESSIONS_PAGE = 10; // every live session is listed, a page at a time, each with its own End (27 P-4)

/** What a room streaming in shows meanwhile: its own shape, so nothing jumps when it lands. */
function RoomLoading({ rows = 4 }: { rows?: number }) {
  return <div className={`${ROOM} grid gap-3`} role="status" aria-busy="true"><Block className="h-6 w-48 !rounded-full" />{Array.from({ length: rows }, (_, i) => <Block key={i} className="h-12 !rounded-[14px]" />)}<span className="sr-only">Loading</span></div>;
}

// a company's contact rule is the strictest its owners set (messages/contact.ts; Q25)
const STRICTEST = "Your company takes the strictest rule its owners set.";

export default async function Settings({ searchParams }: { searchParams: Promise<{ sessions?: string; login?: string; provider?: string; google?: string; x?: string; whatsapp?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/settings");
  // one wave: everything that needs only the viewer is asked at once (it was seven waves, one after another)
  const co = actor.companyId;
  const [me, sessions, companies, terms, exp, del, links, logins, social, company, closing, notices, checks, held, codesLeft, team, startedAt, wants, browse] = await Promise.all([
    settingsFor(actor.personId), sessionsFor(actor.personId, actor.sessionId), companiesOf(actor.personId), termsStatus(actor.personId), exportStatus(actor.personId), deletionStatus(actor.personId), socialLinksOf(co, actor.personId), loginLinksOf(actor.personId), socialCardOf(actor.personId),
    co ? companyById(co) : null, closingPlanFor(actor.personId), prefsOf(actor.personId), passed(actor.personId, co), co ? heldForMe(co) : 0, recoveryCodesLeft(actor.personId),
    co ? Promise.all([membersOf(co), openInvitesOf(co), fieldsOf(co), allFields(), fieldTree(), industryTree(), industriesOf(co)]) : null, onboardedAt(actor.personId), preferencesOf(actor.personId), browsePlanOf(co),
  ]);
  const [members, invites, fields, catalogue, workTree, indTree, ind] = team ?? [[], [], { worked: [], wanted: [] }, [], [], [], null];
  // the Trust Score reads the company's own record, so it says exactly what the record says; its badges and Race face are the record's too
  const [own, plan] = company ? await Promise.all([recordFor(company.handle, actor), planBadgeOf(company.id)]) : [null, null];
  const live = own && !(own.score?.components as { identity?: unknown } | null | undefined)?.identity ? await liveComponents(company!.id) : undefined;
  const sess = sessionPage(sessions, num(sp.sessions), SESSIONS_PAGE);
  const canEdit = allowed(actor, "company.record", null);
  const coLinks = links.filter((l) => l.company_id), myLinks = links.filter((l) => l.person_id === actor.personId);
  const solo = company?.kind === "individual"; // "Just me": the account is the person, so no owner, no company, no head count
  const canManage = allowed(actor, "company.manage_members", null);
  const routing = co ? await routingOf(actor) : null; // who gets the company's jobs first (Checklist 49-50)
  const [ownKey, canKey] = [co ? await modelKeyOf(co) : null, allowed(actor, "company.plan", null)];
  const keySays = ownKey ? `${ownKey.provider === "openrouter" ? "OpenRouter" : "Anthropic"} ····${ownKey.hint}${ownKey.model ? ` · ${ownKey.model}` : ""}` : "Not set";
  const loginNames = logins.map((l) => PROVIDER_LABEL[l.provider as keyof typeof PROVIDER_LABEL] ?? l.provider);
  const steps = setupSteps({ verified: !!me.verified_at, hasPassword: me.has_password, logins: loginNames, twoFactor: !!me.totp_enabled_at, workCard: !!(me.headline || me.bio),
    personChecked: checks.person, company: company ? { solo, checked: checks.entity } : null, onboarded: !!startedAt });
  const notice = noticeSummary(notices);
  const fieldName = (id: string) => catalogue.find((f) => f.id === id)?.name ?? id;
  // an industry or a bracket by its name (sign-up keeps ids; the onboarding answers read back in words)
  const indNames = new Map((indTree.length ? indTree : await industryTree()).flatMap((b) => [[b.id, b.name] as const, ...b.subs.map((x) => [x.id, x.name] as const)]));
  const industryName = (id: string) => indNames.get(id) ?? fieldName(id);
  const picked = [...new Set([...fields.worked, ...fields.wanted])]; // worked in or wanted for: either is a field the company picked
  // the badges the company wears, as its record and the Wire draw them (client call 2026-11-26, 41:14: "you should be able to edit your
  // badges"), and the face it has earned on the Race, which also opens the limited edition pictures
  const face = (own?.company.face ?? null) as "Iron" | "Verdigris" | "Gold" | null;
  const wears = { verified: checks.person && (solo || checks.entity), plan, raiser: !!own?.badges.accreditedRaiser, investor: own?.badges.investor ?? null };
  const wornBadges = company && (wears.verified || wears.plan || wears.raiser || wears.investor || face) ? <><BadgePills b={wears} />{face && <RaceBadge face={face} />}</> : null;
  const tier = company?.investor_plan === "investor_pro" ? "gold" as const : "silver" as const;
  const NONE = { verified: false, plan: null, raiser: false, investor: null };
  const hidden: string[] = company?.hidden_badges ?? [];
  const badgeRows: BadgeRow[] = company ? [
    { id: "verified", name: "Verified", pill: <BadgePills b={{ ...NONE, verified: true }} />, earned: wears.verified, how: solo ? "Pass your identity check" : "Pass your check and the company's", shown: !hidden.includes("verified") },
    { id: "plan", name: plan?.name ?? "House", pill: <PlanBadge code={plan?.code ?? "house"} name={plan?.name ?? "House"} />, earned: !!plan, how: "On Operator or House", shown: !hidden.includes("plan") },
    { id: "raiser", name: "Accredited raiser", pill: <BadgePills b={{ ...NONE, raiser: true }} />, earned: wears.raiser, how: "Close a raise and show its filing", shown: !hidden.includes("raiser") },
    { id: "investor", name: tier === "gold" ? "Investor Pro" : "Investor", pill: <BadgePills b={{ ...NONE, investor: tier }} />, earned: !!company.investor_plan, how: "With an investor plan", saves: true, shown: company.show_investor_badge,
      ...(company.show_investor_badge && !wears.investor ? { note: "Shows once your investor check passes" } : {}) },
    { id: "race", name: face ?? "Iron", pill: <RaceBadge face={face ?? "Iron"} />, earned: !!face, how: "75 confirmed jobs on the Race", shown: !hidden.includes("race") },
  ] : [];

  const tabs: SettingsTab[] = [
    { id: "overview", label: "Overview", sections: ["overview", "preferences"], group: "You", icon: "all" },
    { id: "account", label: "Profile and cards", sections: ["account", "cards", "picture", "badges"], group: "You", icon: "you" },
    { id: "display", label: "Preferences", sections: ["display"], group: "You", icon: "sliders" },
    { id: "security", label: "Sign-in and devices", sections: ["security", "sessions", "connectors"], group: "Security", icon: "lock", ...(me.totp_enabled_at ? {} : { flag: "second factor is off" }) },
    { id: "verification", label: "Verification", sections: ["verification"], group: "Security", icon: "shield", ...(checks.person ? {} : { flag: "your check is not done" }) },
    { id: "company", label: solo ? "Your details" : company ? "Company details" : "Companies", sections: ["companies", "company", "model-key", ...(solo ? ["people", "routing"] : [])], group: company && !solo ? company.name : "Your account", icon: "building" },
    ...(company && !solo ? [{ id: "people", label: "People", sections: ["people", "routing"], group: company.name, icon: "people" as const, count: members.length }] : []),
    ...(company ? [{ id: "record", label: own?.score ? "Record and Trust Score" : "Record", sections: ["record", "trust"], group: solo ? "Your account" : company.name, icon: "chart" as const, ...(own?.score ? { count: own.score.value } : {}) }] : []),
    { id: "notifications", label: "Notifications", sections: ["notifications"], group: "Messages and data", icon: "bell" },
    { id: "privacy", label: "Privacy and data", sections: ["privacy", "data"], group: "Messages and data", icon: "eye" },
  ];

  const tiles: OverviewTile[] = [
    { tab: "account", title: "Profile and cards", hue: TILE_HUE.account!, facts: [{ what: "Headline", value: me.headline || "Not written yet" }, { what: "Pantara Life", value: social?.posted_at ? "Posted" : social ? "Only you" : "Not written yet" }], note: "Work card shown first" },
    { tab: "security", title: "Sign-in and devices", hue: TILE_HUE.security!, facts: [{ what: "Password", value: me.has_password ? "Set" : loginNames.length ? `Via ${loginNames[0]}` : "None" }, { what: "Open sessions", value: String(sessions.length) } /* sessions, not devices: one browser opens many (2026-10-23) */],
      ...(me.totp_enabled_at ? { note: "Second factor on" } : { note: "Second factor is off", flag: true }) },
    { tab: "verification", title: "Verification", hue: TILE_HUE.verification!, facts: [...(company && !solo ? [{ what: company.name, value: checks.entity ? "Checked" : "Not checked" }] : []), { what: "You", value: checks.person ? "Checked" : "Not started" }],
      ...(checks.person ? {} : { note: "Needed to take work", flag: true }) },
    { tab: "display", title: "Preferences", hue: TILE_HUE.display!, facts: [{ what: "Timezone", value: zoneLabel(me.timezone) }, { what: "Currency", value: currencyLabel(me.currency) }, { what: "Dates", value: fmtDate(new Date(), actor.settings) }] },
    { tab: "notifications", title: "Notifications", hue: TILE_HUE.notifications!, facts: [{ what: "In Pantara", value: notice.product }, { what: "Email", value: notice.email }], ...(notice.same ? { note: "Same for every kind" } : {}) },
    { tab: "privacy", title: "Privacy and data", hue: TILE_HUE.privacy!, facts: [{ what: "Who may write", value: RULE[me.contact_rule] ?? me.contact_rule }, { what: "Analytics", value: me.consents.analytics ? "On" : "Off" }, { what: "Product news", value: me.consents.product_mail ? "On" : "Off" }],
      ...(held > 0 ? { note: `${held} message${held === 1 ? "" : "s"} held` } : {}) },
    ...(company ? [{ tab: "company", title: solo ? "Your details" : "Company details", hue: TILE_HUE.company!, facts: [{ what: "Handle", value: `@${company.handle}` }, { what: "Fields", value: picked.length ? picked.slice(0, 2).map(fieldName).join(", ") + (picked.length > 2 ? ` +${picked.length - 2}` : "") : "None picked" }, ...(canKey.ok ? [{ what: "Own model key", value: keySays }] : [])],
      note: company.in_directory ? "Listed in the directory" : "Not in the directory" }] : []),
    ...(company && !solo ? [{ tab: "people", title: "People", hue: TILE_HUE.people!, faces: [...members].sort((a, b) => Number(b.person_id === actor.personId) - Number(a.person_id === actor.personId)).map((m) => ({ key: m.id, initials: initialsOf(m.name, m.email) })),
      facts: [{ what: `${members.length} ${members.length === 1 ? "person" : "people"}`, value: invites.length ? `${invites.length} invitation${invites.length === 1 ? "" : "s"} open` : "No invitations open" }] }] : []),
    ...(company ? [{ tab: "record", title: own?.score ? "Record and Trust Score" : "Record", hue: TILE_HUE.record!,
      big: own?.score ? <ScoreCard value={own.score.value} size="sm" sub="out of 100" /> : undefined, // the platform's one score card (client 2026-12-03)
      facts: [{ what: "Who sees the score", value: cap(audienceWords(company.score_audience)) }] }] : []),
  ];

  return (
    <div className="grid gap-6 pt-2">
      <Hero picture={me.picture ?? null} name={me.name} email={me.email} verified={!!me.verified_at} initials={initialsOf(me.name, me.email)}
        company={company ? { name: company.name, handle: company.handle, role: solo ? null : actor.role } : null} steps={steps} />

      {terms.mustReaccept && terms.current && (
        <PRoom tone="hue" hue={{ solid: "var(--color-delivered)", room: "var(--color-delivered-room)", deep: "var(--color-delivered-deep)" }} className="grid gap-3">
          <H level={3}>The terms changed</H>
          <p className="text-[14px]">Version {terms.current.version} is a material change. Accept it to keep acting; reading needs nothing.</p>
          <ActForm action={A.acceptTermsAction} submit={`Accept version ${terms.current.version}`}><input type="hidden" name="termsVersionId" value={terms.current.id} /></ActForm>
        </PRoom>
      )}

      <SettingsTabs tabs={tabs}>
      <SettingsPanel tab="overview">
        <OverviewRoom tiles={tiles}>
          <PreferencesRoom me={me} notices={notices} card={social}
            company={company ? { name: company.name, in_directory: company.in_directory, score_audience: company.score_audience, score_detail: company.score_detail, personal_profile_attached: company.personal_profile_attached } : null}
            map={own?.map ?? null} showViewers={!!own?.views} logins={loginNames} wants={wants && { ...wants, sectors: wants.sectors.map(fieldName), fund_industries: wants.fund_industries.map(industryName), industries: (wants.industries ?? []).map(industryName) }} />
        </OverviewRoom>
      </SettingsPanel>

      <SettingsPanel tab="account">
        {/* the two cards first, side by side, then the picture and the badges they wear, then the words on the work card (client call
            2026-11-26, 41:14) */}
        <CardsRoom me={{ name: me.name, headline: me.headline, bio: me.bio }} role={company && !solo ? actor.role : null} card={social} tz={me.timezone} workShown={!company || company.personal_profile_attached}
          company={company && !solo ? company.name : null} badges={wornBadges} house={plan?.code === "house"} initials={initialsOf(me.name, me.email)} picture={me.picture ?? null}
          // the profile page exists once the record shows people and the work card says something (records/queries profilesFor)
          profile={company && company.personal_profile_attached && (actor.role === "owner" || actor.role === "manager") && (me.headline || me.bio) ? profileHref(company.handle, actor.personId) : null} />
        <SettingsRoom id="picture" title="Profile picture">
          <PicturePicker picked={me.picture ?? null} initials={initialsOf(me.name, me.email)} house={plan?.code === "house"} face={face} />
        </SettingsRoom>
        {company && (
          <SettingsRoom id="badges" title="Badges">
            <BadgeEditor rows={badgeRows} canEdit={canEdit.ok} why={canEdit.ok ? undefined : canEdit.why} face={face} />
          </SettingsRoom>
        )}
      <SettingsRoom id="account" title="Profile">
        <ProfileEditor me={{ name: me.name, headline: me.headline, bio: me.bio }} />
        {company && <Well label="Your links">
          {myLinks.length === 0 ? <p className="text-[13px] text-ink-3">None yet.</p> : (
            <ul className="grid gap-1 text-[13px]">{myLinks.map((l) => <li key={l.id} className="flex items-center gap-2 flex-wrap"><Pill>{LINK_KIND[l.kind] ?? cap(l.kind)}</Pill><a className="underline break-all" href={l.url} rel="noopener noreferrer">{l.url}</a>
              <ActForm action={A.socialRemoveAction} submit="Remove" tone="line" follow={false} className="inline-block"><input type="hidden" name="id" value={l.id} /></ActForm></li>)}</ul>
          )}
          <ActForm action={A.socialAddAction} submit="Add link" tone="line" follow={false} className="flex gap-2 items-end flex-wrap">
            <Field label="Kind"><Select name="kind" defaultValue="website">{Object.entries(LINK_KIND).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
            <Field label="Link"><Input name="url" type="url" required maxLength={500} placeholder="https://" /></Field>
          </ActForm>
        </Well>}
        <ProfileSoon />
        <Rows label="Email">
          {/* the row opens in place, as the password does; a change waiting on its code stays open */}
          <details className="group" open={!!me.email_pending}>
            <summary className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 md:px-6 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <span className="grid gap-0.5 min-w-0 flex-[1_1_260px]">
                <b className="text-[15px] font-[650] [overflow-wrap:anywhere]">{me.email}</b>{/* an address is never uppercased (26 V-41) */}
                <span className="text-[13.5px] text-ink-2 [overflow-wrap:anywhere]">{me.email_pending ? <>Changing to <b className="text-ink">{me.email_pending}</b>: enter the code sent there.</> : me.verified_at ? "Confirmed" : "Not confirmed"}</span>
              </span>
              <span className="inline-flex items-center h-10 px-4 rounded-full border border-line bg-surface text-[13.5px] font-semibold group-open:hidden">{me.email_pending ? "Enter the code" : "Change your address"}</span>
              <span className="hidden group-open:inline-flex items-center h-10 px-4 text-[13.5px] font-semibold text-ink-2">Close</span>
            </summary>
            <div className="px-5 pb-5 md:px-6">
              {me.email_pending ? (
                <div className="grid gap-3">
                  <ActForm action={A.confirmEmailAction} submit="Confirm new address" tone="dark" className="grid gap-3 max-w-[320px]"><Field label="Code sent to the new address"><Input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} /></Field></ActForm>
                  {/* no code, or the new address typed wrong: send it again, or drop the change and start over (design/22 A6) */}
                  <div className="flex items-start gap-2 flex-wrap text-[13px]">
                    <ActForm action={A.resendEmailChangeAction} submit="Send the code again" tone="line" follow={false} className="[&>div]:mt-0"><span /></ActForm>
                    <ActForm action={A.cancelEmailChangeAction} submit="Cancel the change" tone="line" follow={false} className="[&>div]:mt-0"><span /></ActForm>
                  </div>
                </div>
              ) : !me.verified_at ? (
                // not confirmed yet: the address is corrected without the old one's code (B07)
                <div className="grid gap-3 max-w-[420px] justify-items-start">
                  <ActForm action={correctEmailAction} submit="Use this address" tone="dark" className="grid gap-3 w-full"><Field label="Correct email"><Input name="email" type="email" autoComplete="off" required /></Field></ActForm>
                  <a href="/verify" className="text-[13.5px] font-semibold underline">Enter the code</a>
                </div>
              ) : me.has_password ? (
                <ActForm action={A.emailAction} submit="Change email" tone="dark" className="grid md:grid-cols-2 gap-3 max-w-[760px]">
                  {/* the account this form belongs to, for the password manager: told the username, it stops putting the saved address into the new
                      address box, and with the row closed it fills nothing on its own (it filled both, so the form read as already typed) */}
                  <input type="email" autoComplete="username" value={me.email} readOnly hidden aria-hidden tabIndex={-1} />
                  <Field label="New email"><Input name="email" type="email" autoComplete="off" data-1p-ignore data-lpignore="true" /></Field>
                  <PasswordField label="Your password" name="password" autoComplete="current-password" />
                </ActForm>
              ) : (
                // no password to prove it is you: the act would refuse (NO_PASSWORD_YET), so say the way round before anything is typed
                <p className="text-[13.5px] text-ink-2 max-w-[62ch]">You sign in with {loginNames.join(" or ") || "a connected provider"}, so there is no password to prove it is you. Set one first with <a href="/forgot" className="font-semibold underline">Forgotten your password?</a> (a code comes to this address), then change the address here.</p>
              )}
            </div>
          </details>
        </Rows>
      </SettingsRoom>
      </SettingsPanel>

      <SettingsPanel tab="display">
      <SettingsRoom id="display" title="Preferences">
        <Rows>
          <Row title="Timezone">
            {/* every zone, by region, as a place and its offset; the stored id stays the value (raw "Europe/London" ids, ten of them, 2026-10-23) */}
            <InstantForm action={A.settingsAction} className="flex items-center gap-3 flex-wrap"><Select name="timezone" aria-label="Timezone" defaultValue={me.timezone} className="w-auto min-w-[220px] max-w-full">
              {zoneGroups(me.timezone).map((g) => <optgroup key={g.region} label={g.region}>{g.zones.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}</optgroup>)}
            </Select></InstantForm>
          </Row>
          <Row title="Currency" sub="A price in another currency also shows roughly what it is in yours.">
            <InstantForm action={A.settingsAction} className="flex items-center gap-3 flex-wrap"><Select name="currency" aria-label="Currency" defaultValue={me.currency} className="w-auto min-w-[220px] max-w-full">{CURRENCIES.map((c) => <option key={c} value={c}>{currencyLabel(c)}</option>)}</Select></InstantForm>
          </Row>
          <Row title="Country">
            {/* a list, not a box: a typed country saved with its own Save button beside rows that save as they change (fix 2026-10-23) */}
            <InstantForm action={A.settingsAction} className="flex items-center gap-3 flex-wrap"><Select name="country" aria-label="Country" defaultValue={me.country ?? ""} className="w-auto min-w-[220px] max-w-full">
              {!me.country && <option value="" disabled>Choose your country</option>}
              {me.country && !countryNames().includes(me.country) && <option value={me.country}>{me.country}</option>}
              {countryNames().map((c) => <option key={c}>{c}</option>)}
            </Select></InstantForm>
          </Row>
          <Row title="Contract law">
            <InstantForm action={A.settingsAction} className="flex items-center gap-3 flex-wrap"><Select name="contractLaw" aria-label="Contract law" defaultValue={me.contract_law ?? ""} className="w-auto min-w-[220px]"><option value="">Not chosen yet</option>{Object.entries(CONTRACT_LAWS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></InstantForm>
          </Row>
          <Row title="Date format">
            <InstantForm action={A.settingsAction} className="flex items-center gap-3 flex-wrap"><Select name="dateFormat" aria-label="Date format" defaultValue={me.date_format} className="w-auto min-w-[220px]">{DATE_FORMATS.map((c) => <option key={c} value={c}>{dateFormatLabel(c, new Date(), me.timezone)}</option>)}</Select></InstantForm>
          </Row>
        </Rows>
      </SettingsRoom>
      </SettingsPanel>

      <SettingsPanel tab="security">
      <SettingsRoom id="security" title="Sign-in and devices">
        <Rows label="How you sign in">
          {me.has_password ? (
            // the row opens in place: no second form under the list
            <details className="group">
              <summary className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 md:px-6 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span className="grid gap-0.5 min-w-0 flex-[1_1_260px]"><b className="text-[15px] font-[650]">Password</b><span className="text-[13.5px] text-ink-2">Set. Changing it signs every other device out.</span></span>
                <span className="inline-flex items-center h-10 px-4 rounded-full border border-line bg-surface text-[13.5px] font-semibold group-open:hidden">Change your password</span>
                <span className="hidden group-open:inline-flex items-center h-10 px-4 text-[13.5px] font-semibold text-ink-2">Close</span>
              </summary>
              <div className="px-5 pb-5 md:px-6">
                <ActForm action={A.passwordAction} submit="Change password" tone="dark" className="grid md:grid-cols-2 gap-3 max-w-[760px]">
                  <PasswordField label="Current password" name="current" autoComplete="current-password" />
                  <PasswordField label="New password" hint="At least 12 characters. Every other device is signed out." name="next" minLength={12} autoComplete="new-password" />
                </ActForm>
              </div>
            </details>
          ) : <Row title="Password" sub={`None: you sign in with ${loginNames.join(" or ") || "a provider"}.`} />}
          <Row title="Second factor" tone={me.totp_enabled_at ? undefined : "ask"} stack={!!me.totp_enabled_at}
            sub={me.totp_enabled_at ? "On: a six-digit code from your authenticator app at every sign-in." : "A six-digit code from an authenticator app, asked for at every sign-in. Your account is safer with it on."}>
            <TwoFactor enabled={!!me.totp_enabled_at} codesLeft={me.totp_enabled_at ? codesLeft : 0} />
          </Row>
          {/* with the Studio's Google on, Google's sign-in lives in its one row below (owner 2026-12-05) */}
          {(() => { const g = !!googlePort(), offered = offeredProviders().filter((x) => !(g && x === "google")), links = logins.filter((l) => !(g && l.provider === "google"));
            return (offered.length > 0 || links.length > 0) && <div className="px-5 py-4 md:px-6"><ConnectedLogins offered={offered} links={links} hasPassword={me.has_password} note={sp.provider === "google" && g ? null : loginSays(sp.login, sp.provider ?? "")} fmt={actor.settings} /></div>; })()}
          {!googlePort() && await (async () => { const c = await googleConnectionOf(actor); return c && ( // hidden connector: a grant made before stays revocable
            <div className="px-5 py-4 md:px-6 flex flex-wrap items-center gap-3"><span className="grid min-w-0 flex-1"><b className="text-[15px] font-[650]">Gmail in the Studio</b><span className="text-[13px] text-ink-2 truncate">{c.email} is still connected. Turn it off to remove Pantara&rsquo;s access.</span></span>
              <ActForm action={disconnectGoogleAction} submit="Turn off" tone="line" confirm={`Press again: Pantara stops having access to ${c.email}'s mail.`}>{null}</ActForm></div>); })()}
          {googlePort() && <GoogleSettings c={await googleConnectionOf(actor)} word={sp.google}
            signIn={{ offered: offeredProviders().includes("google"), email: logins.find((l) => l.provider === "google")?.email ?? null, linked: logins.some((l) => l.provider === "google"), note: sp.provider === "google" ? loginSays(sp.login, "google") : null }} />}
          {/* apps the Studio reads for the member (client 2026-12-12); a link made before stays removable while the app is hidden */}
          {await (async () => { const [apps, t, x, w] = await Promise.all([appsOf(actor, "/settings#connections"), telegramOf(actor), xConnectionOf(actor), whatsappOf(actor)]); return apps.length > 0 && (
            <div id="connections" className="grid gap-3 px-5 py-4 md:px-6 scroll-mt-20">
              <span className="grid gap-0.5"><b className="text-[15px] font-[650]">Connectors</b><span className="text-[13px] text-ink-2">Apps Pantara AI reads in your chats when it helps, as in Claude. Yours alone, not your company&rsquo;s. Nothing is sent until you press Send.</span></span>
              <ul className="grid gap-2">
                {apps.map((a) => <AppRow key={a.app} a={a.app === "telegram" ? { ...a, connect: null } : a} />)}
                {(telegramPort() || t) && <TelegramSettings c={t} />}
                <XSettings c={x} word={sp.x} />
                <WhatsAppSettings c={w} word={sp.whatsapp} />
              </ul>
            </div>); })()}
        </Rows>
      </SettingsRoom>

      <SettingsRoom id="sessions" title="Sessions and devices">
        {/* this device first, then the rest by last seen, a page at a time: every session can be seen and ended alone (27 P-4) */}
        {/* said once, not on every row: a host that is told no address or country cannot name a place (26 C-16) */}
        {sessions.length > 0 && !sessions.some((x) => x.network || x.country) && <p className="text-[12.5px] text-ink-2">Each sign-in shows its browser and when it was last used.</p>}
        <Rows label="Signed in now">
          {sess.rows.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-x-6 gap-y-3 flex-wrap px-5 py-4 md:px-6">
              <div className="flex items-center gap-3.5 min-w-0 flex-[1_1_300px]">
                <span aria-hidden className="grid place-items-center size-11 shrink-0 rounded-[14px] bg-sunk"><Icon name={deviceIcon(s.device_label)} size={20} /></span>
                <div className="grid gap-0.5 min-w-0 text-[13.5px]">
                  {/* where it began: the coarse network and the CDN's country, whichever the host could tell (SPEC §Settings · 3) */}
                  <div className="font-semibold text-[15px] flex items-center gap-x-2 gap-y-1 flex-wrap">{s.device_label || "A browser"}{s.current && <Pill className="!bg-verified-room !text-verified-deep">This device</Pill>}</div>
                  {(s.network || s.country) ? <div className="text-ink-2">{[s.network, countryName(s.country)].filter(Boolean).join(" · ")}</div>
                    : sessions.some((x) => x.network || x.country) && <div className="text-ink-3">Place not recorded</div>}
                  {/* the device's own place, when its browser allowed it (0052), to about a kilometre; else the network's country above */}
                  {s.place_lat !== null && s.place_lon !== null && (
                    <div className="flex items-center gap-x-2 gap-y-1 flex-wrap text-[12.5px] text-ink-2">
                      <span>Near <a className="underline text-[12px] tabular-nums" rel="noopener noreferrer" target="_blank" href={`https://www.openstreetmap.org/?mlat=${s.place_lat}&mlon=${s.place_lon}#map=12/${s.place_lat}/${s.place_lon}`}>{Number(s.place_lat).toFixed(2)}, {Number(s.place_lon).toFixed(2)}</a>{s.place_accuracy_m !== null && s.place_accuracy_m > 1500 && <> · within {Math.round(s.place_accuracy_m / 1000)} km</>} · from the device, {fmtDateTime(s.place_at, actor.settings)}</span>
                      <ActForm action={A.clearPlaceAction} submit="Forget it" tone="line" follow={false} className="inline-block [&>div]:mt-0 [&_button]:!min-h-7 [&_button]:!py-0 [&_button]:text-[12px]"><input type="hidden" name="sessionId" value={s.id} /></ActForm>
                    </div>
                  )}
                  {s.current && <DevicePlace has={s.place_lat !== null} />}
                  <div className="text-ink-3 text-[12px]">Signed in {fmtDateTime(s.created_at, actor.settings)} · last used {fmtDateTime(s.last_seen_at, actor.settings)}</div>
                </div>
              </div>
              <ActForm action={A.endSessionAction} submit={s.current ? "Sign out" : "End"} tone="line" follow={s.current} className="[&>div]:mt-0"><input type="hidden" name="sessionId" value={s.id} /></ActForm>
            </div>
          ))}
        </Rows>
        {sess.pages > 1 && (
          <nav aria-label="Pages of sessions" className="flex items-center gap-3 flex-wrap text-[13px]">
            <span className="text-ink-2">Sessions {sess.from} to {sess.to} of {sess.total}</span>
            {sess.page > 1 && <a className="underline font-semibold" href={`/settings?sessions=${sess.page - 1}#sessions`}>Newer</a>}
            {sess.page < sess.pages && <a className="underline font-semibold" href={`/settings?sessions=${sess.page + 1}#sessions`}>Older</a>}
          </nav>
        )}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* the country is looked up from the sign-in's address when the host sends none (core/geo.ts); DB-IP's licence asks for this link */}
          {sessions.some((x) => x.country) ? <p className="text-[11.5px] text-ink-2">Countries are worked out from where each sign-in came from; the address itself is not kept. A device&apos;s own place is kept only where its browser allowed location, to about a kilometre. <a href="https://db-ip.com" className="underline">IP Geolocation by DB-IP</a></p> : <p className="text-[11.5px] text-ink-2">A device&apos;s own place is kept only where its browser allowed location, to about a kilometre.</p>}
          {sessions.length > 1 && <ActForm action={A.endOthersAction} submit="Sign every other device out" tone="quiet" follow={false} className="[&>div]:mt-0"><span /></ActForm>}
        </div>
      </SettingsRoom>
      </SettingsPanel>

      <SettingsPanel tab="verification"><Suspense fallback={<RoomLoading />}><VerificationRoom actor={actor} timezone={actor.settings} /></Suspense></SettingsPanel>

      <SettingsPanel tab="company">
      {/* the own model key on the tab's index (user 2026-11-17) */}
      <div className="grid gap-5 xl:grid-cols-[232px_minmax(0,1fr)] items-start">
      <nav aria-label="On this tab" className="xl:sticky xl:top-[88px] min-w-0 rounded-[22px] bg-surface border border-line p-3 grid gap-2">
        <p className="px-2.5 pt-1 text-[13px] font-semibold text-ink-3">On this tab</p>
        <ul className="flex flex-wrap gap-1 xl:grid xl:gap-0.5 text-[14px] font-semibold">
          {[["companies", "Companies"], ...(company ? [["company", solo ? "Your details" : "Company details"]] : []), ...(company && solo ? [["people", "People"]] : [])].map(([id, label]) => (
            <li key={id}><a href={`#${id}`} className="flex items-center min-h-10 px-2.5 rounded-[12px] hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink">{label}</a></li>
          ))}
        </ul>
        {company && canKey.ok && (
          <a href="#model-key" className="grid gap-1 rounded-[16px] border border-line px-3.5 py-3 transition-colors hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink">
            <span className="flex items-center gap-2 text-[14px] font-[650] text-ink"><span aria-hidden className="grid place-items-center size-6 shrink-0 rounded-[8px] bg-brand-soft text-brand-ink"><Icon name="bolt" size={14} /></span>Your own model key</span>
            <span className="text-[13px] font-semibold text-ink [overflow-wrap:anywhere]">{keySays}</span>
            <span className="text-[12.5px] text-ink-2">{ownKey ? "The Studio and Pantara AI use it; no Pantara credits." : "Use your OpenRouter or Anthropic key and take no Pantara credits."}</span>
          </a>
        )}
      </nav>
      <div className="grid gap-5 min-w-0">
      <SettingsRoom id="companies" title="Companies">
        {companies.length === 0 ? <p className="text-[13.5px] text-ink-2">You are not on a company yet. An invitation from a colleague adds you to theirs.</p> : (
          <ul className={LIST}>
            {companies.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-x-4 gap-y-3 flex-wrap bg-surface px-4 py-3.5 md:px-5">
                <span className="flex items-center gap-3 min-w-0">
                  <IdentitySquare handle={c.handle} size={36} />
                  <span className="grid gap-0.5 min-w-0"><span className="text-[15px] font-[650] truncate">{c.name}</span><span className="text-[13px] text-ink-2 truncate">@{c.handle}{c.kind === "individual" ? " · your own account" : ` · ${stateWord("role", c.role)}`}{c.state !== "active" ? ` · ${stateWord("company", c.state)}` : ""}</span></span>
                </span>
                {c.id === actor.companyId ? <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[13px] font-semibold bg-brand-soft text-brand-ink"><Icon name="check" size={13} />Acting as this one</span> : c.state !== "active" && c.state !== "restricted" ? null /* nothing is done as a suspended, removed or closed one (24 A-1) */ : (
                  <ActForm action={A.switchCompanyAction} submit={`Act as ${c.name}`} tone="line" className="[&>div]:mt-0"><input type="hidden" name="companyId" value={c.id} /></ActForm>
                )}
              </li>
            ))}
          </ul>
        )}
      </SettingsRoom>

      {company && (
        <SettingsRoom id="company" title={solo ? `Your details · @${company.handle}` : `Company · @${company.handle}`}>
          <Well label="Links" sub={solo ? "Each one shows on your record." : "Each one shows on the company's record."}>
            {coLinks.length === 0 ? <p className="text-[13px] text-ink-2">None yet.</p> : (
              <ul className={LIST}>{coLinks.map((l) => (
                <li key={l.id} className="flex items-center gap-x-3 gap-y-2 flex-wrap bg-surface px-4 py-3 min-w-0">
                  <span className="w-[72px] shrink-0 text-[13px] font-semibold text-ink-2">{LINK_KIND[l.kind] ?? cap(l.kind)}</span>
                  <a className="flex-1 min-w-0 text-[14px] font-semibold break-all hover:underline" href={l.url} rel="noopener noreferrer">{l.url}</a>
                  {canEdit.ok && <ActForm action={A.socialRemoveAction} submit="Remove" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="id" value={l.id} /></ActForm>}
                </li>))}</ul>
            )}
            {canEdit.ok && <ActForm action={A.socialAddAction} submit="Add link" tone="line" follow={false} className={`grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)] ${FOOT}`}><input type="hidden" name="onCompany" value="on" />
              <Field label="Kind"><Select name="kind" defaultValue="website">{Object.entries(LINK_KIND).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
              <Field label="Link"><Input name="url" type="url" required maxLength={500} placeholder="https://" /></Field>
            </ActForm>}
          </Well>
          {canEdit.ok ? (
            <>
              <Well label={solo ? "About you" : "About the company"} className="border-t border-line pt-6">
                <ActForm action={A.companyAction} submit={solo ? "Save your details" : "Save company"} keep className={`grid md:grid-cols-2 gap-4 ${FOOT}`}>
                  <Field label={solo ? "Name on your record" : "Name"}><Input name="name" defaultValue={company.name} maxLength={120} /></Field>
                  <Field label="Trade"><Input name="trade" defaultValue={company.trade ?? ""} maxLength={120} /></Field>
                  <Field label="Location"><Input name="location" defaultValue={company.location ?? ""} maxLength={120} /></Field>
                  <Field label={solo ? "Size" : "How many people work there"}><Select name="size" defaultValue={company.size ?? ""}><option value="">Not said</option>{SIZES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
                  {!solo && <Field label="Where it is registered"><Input name="registeredIn" defaultValue={company.registered_in ?? ""} maxLength={80} /></Field>}
                  {!solo && <Field label="Website"><Input name="website" type="url" defaultValue={company.website ?? ""} maxLength={300} /></Field>}
                  {!solo && <Field label="Company number"><Input name="registrationNumber" defaultValue={company.registration_number ?? ""} maxLength={60} /></Field>}
                  {/* registration_pending: the company is not registered yet, so it has no number and a number typed beside it is not kept (companies/acts/company) */}
                  {!solo && <label className="flex items-start gap-2.5 text-[13.5px] md:self-end md:pb-1 cursor-pointer"><input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-brand" name="registrationPending" defaultChecked={company.registration_pending} /><span className="grid gap-0.5"><span className="font-semibold">Not registered yet, so no company number</span><span className="text-[12.5px] text-ink-2">Ticked, any number above is cleared when you save.</span></span></label>}
                  <div className="md:col-span-2"><Field label="Description"><Textarea name="description" defaultValue={company.description ?? ""} maxLength={4000} /></Field></div>
                  <div className={`md:col-span-2 ${LIST}`}>
                    <div className="flex items-center gap-4 bg-surface px-4 py-3.5 md:px-5">
                      <span className="grid gap-0.5 flex-1 min-w-0"><b className="text-[14.5px] font-[650]">Listed in the directory and search</b><span className="text-[13px] text-ink-2">Off, nobody finds {solo ? "you" : "it"} by searching; the record still opens from its link.</span></span>
                      <Switch name="inDirectory" label="Listed in the directory and search" defaultChecked={company.in_directory} />
                    </div>
                    <div className="flex items-center gap-4 bg-surface px-4 py-3.5 md:px-5">
                      <span className="grid gap-0.5 flex-1 min-w-0"><b className="text-[14.5px] font-[650]">Hide my connections</b><span className="text-[13px] text-ink-2">On, nobody is shown a route, a reach or a company in common through {solo ? "you" : "it"}; {solo ? "your" : "its"} own map stays as it is.</span></span>
                      <Switch name="hideConnections" label="Hide my connections" defaultChecked={company.hide_connections} />
                    </div>
                  </div>
                </ActForm>
              </Well>
              <Well label="Industry" className="border-t border-line pt-6">
                {/* one main sub-bracket and up to two more, from the one list (client checklist, item 73); their own words filed by Pantara AI */}
                <ActForm action={A.industryAction} submit="Save industry" tone="line" className={`grid gap-3 max-w-[640px] ${FOOT}`}>
                  <IndustryPicker tree={indTree} main={ind?.main?.id ?? null} more={ind?.more.map((m) => m.id) ?? []} other={ind?.note?.words ?? null} filedAs={ind?.note?.filed_name ?? null} max={MAX_MORE_INDUSTRIES} />
                </ActForm>
                {/* the registered activity codes fill it in (item 74.2): read from Companies House, or typed */}
                <div className="grid gap-3 max-w-[640px] mt-5">
                  <p className="text-[13px] text-ink-2">{ind?.codes.length ? <>Registered under {ind.codes.map((c) => `${SCHEME_LABEL[c.scheme as keyof typeof SCHEME_LABEL]} ${c.code}${c.source === "register" ? " (from the register)" : ""}`).join(", ")}.</> : "Your registered activity codes can fill in your industry."}</p>
                  <ActForm action={A.industryCodesAction} submit="Fill in from Companies House" tone="line" className="[&>div]:mt-0"><input type="hidden" name="from" value="register" /></ActForm>
                  <ActForm action={A.industryCodesAction} submit="Fill in from these codes" tone="line" className={`grid gap-3 ${FOOT}`}>
                    <Field label="Your activity codes" hint="UK SIC like 56102, EU NACE like 56.10, or US NAICS like 722515. Separate them with commas."><Input name="codes" maxLength={120} placeholder="56102, 47910" /></Field>
                    <Field label="Which list"><Select name="scheme" defaultValue="sic"><option value="sic">UK SIC 2007</option><option value="nace">EU NACE Rev. 2</option><option value="naics">US NAICS 2022</option></Select></Field>
                  </ActForm>
                </div>
              </Well>
              <Well label="Fields of work" className="border-t border-line pt-6">
                {/* the one fields-of-work list by bracket (item 76); a worker picks up to five, and Capital and Introductions are not on it */}
                <InstantForm action={A.fieldsAction} className="grid gap-5">
                  <FieldPicker tree={workTree} name="worked" picked={fields.worked} max={MAX_WORK_FIELDS} legend="Fields you work in" />
                  <FieldPicker tree={workTree} name="wanted" picked={fields.wanted} legend="Fields you want to be found for" />
                </InstantForm>
              </Well>
              <Well label="Address" className="border-t border-line pt-6">
                <ActForm action={A.handleAction} submit="Change handle" tone="line" className={`grid gap-3 max-w-[480px] ${FOOT}`}>
                  <Field label="Handle" hint={`Your record's address, /record/${company.handle}. The old one keeps sending people here.`}><Input name="handle" defaultValue={company.handle} pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]" /></Field>
                </ActForm>
              </Well>
            </>
          ) : <p className="text-[13px] text-ink-2">{canEdit.why}</p>}
        </SettingsRoom>
      )}
      {company && (
        <SettingsRoom id="model-key" title="Your own model key">
          {!canKey.ok ? <p className="text-[13px] text-ink-2">{ownKey ? "Your company uses its own model key, so the Studio and Pantara AI take no Pantara credits. Only an owner sees or changes it." : "Only an owner can add a model key."}</p> : (<>
            {ownKey && (
            <div className={LIST}>
              <div className="flex items-center justify-between gap-x-4 gap-y-3 flex-wrap bg-surface px-4 py-3.5 md:px-5">
                <span className="grid gap-0.5 min-w-0"><span className="text-[14.5px] font-[650]">{ownKey.provider === "openrouter" ? "OpenRouter" : "Anthropic"} key ending in {ownKey.hint}</span>{ownKey.model && <span className="text-[13px] text-ink-2 [overflow-wrap:anywhere]">Default model {ownKey.model}; the Studio&apos;s model picker is hidden</span>}</span>
                <ActForm action={A.modelKeyRemoveAction} submit="Remove" tone="line" className="[&>div]:mt-0" confirm="Remove this key? The Studio and Pantara AI go back to Pantara's model and credits.">{null}</ActForm>
              </div>
            </div>
            )}
            {/* replacing saves over the key in one step, never a gap on Pantara's credits (review 2026-11-17) */}
            <ActForm action={A.modelKeySetAction} submit={ownKey ? "Replace key" : "Save key"} className={`grid md:grid-cols-2 gap-4 ${FOOT}`}>
              <Field label="Provider"><Select name="provider" defaultValue={ownKey?.provider ?? "openrouter"}><option value="openrouter">OpenRouter</option><option value="anthropic">Anthropic</option></Select></Field>
              <Field label="Key" hint="Checked with the provider before it is saved; only its last four characters are shown again."><Input name="key" type="password" autoComplete="off" required maxLength={300} /></Field>
              <div className="md:col-span-2"><Field label="Default model" hint="As the provider names it, e.g. anthropic/claude-sonnet-5.5 on OpenRouter or claude-sonnet-5-5 on Anthropic. It replaces the Studio's model picker."><Input name="model" required maxLength={120} autoComplete="off" defaultValue={ownKey?.model ?? undefined} /></Field></div>
            </ActForm>
          </>)}
        </SettingsRoom>
      )}
      {company && solo && <PeopleRoom actor={actor} members={members} invites={invites} canManage={canManage} />}
      {company && solo && routing && <RoutingRoom r={routing} fields={catalogue} gate={allowed(actor, "company.edit", null)} solo />}
      </div>
      </div>
      </SettingsPanel>
      {company && !solo && <SettingsPanel tab="people"><PeopleRoom actor={actor} members={members} invites={invites} canManage={canManage} />{routing && <RoutingRoom r={routing} fields={catalogue} gate={allowed(actor, "company.edit", null)} />}</SettingsPanel>}
      {company && (
        <SettingsPanel tab="record">
          {own?.score && <TrustRoom r={own} live={live} tz={me.timezone} canEdit={canEdit.ok} />}
          <Suspense fallback={<RoomLoading rows={6} />}><RecordRoom actor={actor} /></Suspense>
        </SettingsPanel>
      )}

      <SettingsPanel tab="notifications"><Suspense fallback={<RoomLoading rows={8} />}><NotificationPrefs personId={actor.personId} /></Suspense></SettingsPanel>

      <SettingsPanel tab="privacy">
      <SettingsRoom id="privacy" title="Privacy">
        <Rows>
          <Row stack title="Who may write to you" sub={`${held > 0 ? `Checked when a message is sent: ${held} message${held === 1 ? " is" : "s are"} held under this rule right now; they arrive if you open up.` : "Checked when a message is sent, not just shown."}${company && !solo ? ` ${STRICTEST}` : ""}`}>
            <InstantForm action={A.settingsAction} className="flex items-center gap-3 flex-wrap">
              <Choice label="Who may write to you" name="contactRule" value={me.contact_rule} options={[{ value: "anyone", label: "Anyone" }, { value: "worked_with", label: "Companies I have worked with" }, { value: "nobody", label: "Nobody" }]} />
            </InstantForm>
          </Row>
          <Row stack title="Browse privately" sub={browse?.allowed
            ? `How you show in the "who viewed" of the records you open. Writing to someone, asking to take their work, asking for an introduction or offering a vouch always shows who you are.${browse.whileSeen ? "" : ` While private, your own "who viewed" shows only the count.`}`
            : `Open any record without your name in its "who viewed": as "a member in your field and city", or only as one more view. It comes with Operator and House${browse ? `; ${browse.name} does not include it` : ""}.`}>
            {browse?.allowed
              ? <InstantForm action={A.settingsAction} className="flex items-center gap-3 flex-wrap"><Choice label="Browse privately" name="browseMode" value={me.browse_mode} options={[{ value: "visible", label: "Visible" }, { value: "partly", label: "Partly private" }, { value: "private", label: "Fully private" }]} /></InstantForm>
              : <Link href="/premium" className="text-[13px] underline font-semibold w-fit">See the plans</Link>}
          </Row>
          <Row title="Non-essential analytics" sub="Never your work.">
            <InstantForm action={A.consentAction} className="flex items-center gap-3 flex-row-reverse"><input type="hidden" name="key" value="analytics" /><Switch name="allowed" label="Allow non-essential analytics" defaultChecked={!!me.consents.analytics} /></InstantForm>
          </Row>
          {/* the choice is kept now, so the first product mail ever sent goes only to those who said yes */}
          <Row title="Product news by email">
            <InstantForm action={A.consentAction} className="flex items-center gap-3 flex-row-reverse"><input type="hidden" name="key" value="product_mail" /><Switch name="allowed" label="Send me product news by email" defaultChecked={!!me.consents.product_mail} /></InstantForm>
          </Row>
        </Rows>
      </SettingsRoom>

      {company && <Suspense fallback={<RoomLoading rows={2} />}><OutcomesRoom actor={actor} /></Suspense>}
      {company && <Suspense fallback={<RoomLoading rows={1} />}><StyleRoom actor={actor} /></Suspense>}
      {company && <Suspense fallback={<RoomLoading rows={3} />}><MemoryRoom actor={actor} tz={me.timezone} /></Suspense>}

      <DataRoom actor={actor} exp={exp} del={del} plan={closing} />
      </SettingsPanel>
      </SettingsTabs>

      {/* the terms every account accepted, one press from Settings (audit 2026-11-10, bug 9), as a small line at the foot (client call
          2026-11-26, 41:14: "It's like version 1.0 draft. This needs to be hidden somewhere, like version in the bottom") */}
      <footer className="pt-5 border-t border-line text-[12px] text-ink-3">
        <Link className="hover:underline hover:text-ink-2" href="/promises">Terms and what Pantara promises</Link>{terms.current && <> · version {terms.current.version}</>}
      </footer>
    </div>
  );
}
