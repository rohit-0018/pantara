// Settings · Your preferences (client call 2026-10-19, item 18: "view your preferences across the board, across the platform"): every
// choice this person and their company made, wherever it lives, read in one list in plain words, each with the one link that changes it.
// Read only: the controls stay where they are, so there is still one place to change each thing and nothing can disagree. Since the
// revamp (2026-10-22) it folds under the Overview tiles: the tiles say the few that matter, this says every one.
import { HIDEABLE_FIELDS, audienceWords, fieldWords, type VisibilityMap } from "@/core/visibility";
import { CATEGORY_LABEL } from "@/modules/notifications/schema";
import { Icon, type IconName } from "@/ui/icons";
import { TILE_HUE, hueVars } from "./OverviewRoom";
import { AUDIENCE_LABEL, audiences, SOCIAL_ITEMS } from "../../cards";
import { INTENTS, ACCEPT_KINDS, CHEQUE_BANDS } from "../../wants";
import { fmt, currencyLabel } from "@/core/money";
import { dateFormatLabel, zoneLabel } from "@/core/when";

type Row = { what: string; value: string; href: string; tone?: "on" | "off" };
type Group = { title: string; tab: string; icon: IconName; rows: Row[] };

const RULE: Record<string, string> = { anyone: "Anyone on Pantara", worked_with: "Only companies you have worked with", nobody: "Nobody" };
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const EMAIL: Record<string, string> = { each: "an email each time", digest: "an hourly digest", off: "no email" };
const yes = (on: boolean, y = "On", n = "Off"): Pick<Row, "value" | "tone"> => ({ value: on ? y : n, tone: on ? "on" : "off" });

type Wants = { intents: string[]; intent_note: string | null; sectors: string[]; industries?: string[]; industry_other?: string | null; monthly_budget_minor?: bigint | null; monthly_budget_currency?: string | null; fund_stages: string[]; fund_industries: string[]; min_job_minor: bigint | null; min_job_currency: string | null; accept_kinds: string[]; cheque_band: string | null };
const said = (l: string[]) => (l.length ? l.join(", ") : "Not said");

export function PreferencesRoom({ me, notices, company, map, card, showViewers, logins, wants }: {
  me: { timezone: string; currency: string; date_format: string; contact_rule: string; totp_enabled_at: Date | null; has_password: boolean; consents: Record<string, boolean> };
  notices: { category: string; product: boolean; email: string }[];
  company: { name: string; in_directory: boolean; score_audience: string; score_detail: string; personal_profile_attached: boolean } | null;
  map: VisibilityMap | null;
  card: { shown: unknown; posted_at: Date | null } | null;
  showViewers: boolean;
  logins: string[];
  wants?: Wants | null;
}) {
  const groups: Group[] = [
    // what they said at sign-up (0054); each row opens its own onboarding question again (Kirill 2026-10-21)
    { title: "What you came for", tab: "display", icon: "sliders", rows: [
      { what: "What brings you", value: said((wants?.intents ?? []).map((i) => INTENTS.find((x) => x.id === i)?.label ?? i)), href: "/start?step=intent" },
      ...(wants?.intent_note ? [{ what: "In your words", value: wants.intent_note, href: "/start?step=intent" }] : []),
      ...(wants?.industries?.length || wants?.industry_other ? [{ what: "Your industry", value: said([...(wants.industries ?? []), ...(wants.industry_other ? [wants.industry_other] : [])]), href: "/start?step=sectors" }] : []),
      { what: "Fields of work", value: said(wants?.sectors ?? []), href: "/start?step=sectors" },
      ...(wants?.monthly_budget_minor ? [{ what: "Monthly budget", value: `${fmt(wants.monthly_budget_minor, wants.monthly_budget_currency ?? me.currency)} a month`, href: "/start?step=prefs" }] : []),
      ...(wants?.fund_stages.length || wants?.fund_industries.length ? [{ what: "You fund", value: said([...wants.fund_stages, ...wants.fund_industries]), href: "/start?step=sectors" }] : []),
      { what: "Smallest job worth your time", value: wants?.min_job_minor ? `${fmt(wants.min_job_minor, wants.min_job_currency ?? me.currency)}+` : "Any", href: "/start?step=prefs" },
      { what: "Besides money", value: said((wants?.accept_kinds ?? []).map((k) => ACCEPT_KINDS.find((x) => x.id === k)?.label ?? k)), href: "/start?step=prefs" },
      ...(wants?.cheque_band ? [{ what: "Usual cheque", value: CHEQUE_BANDS.find((b) => b.id === wants.cheque_band)?.label ?? wants.cheque_band, href: "/start?step=prefs" }] : []),
    ] },
    { title: "How things are shown to you", tab: "display", icon: "sliders", rows: [
      { what: "Timezone", value: zoneLabel(me.timezone), href: "/settings#display" },
      { what: "Currency", value: currencyLabel(me.currency), href: "/settings#display" },
      { what: "Date format", value: dateFormatLabel(me.date_format, new Date(), me.timezone), href: "/settings#display" },
    ] },
    { title: "Who may reach you", tab: "privacy", icon: "eye", rows: [
      { what: "Who may write to you", value: RULE[me.contact_rule] ?? me.contact_rule, href: "/settings#privacy", ...(me.contact_rule === "nobody" ? { tone: "off" as const } : {}) },
      { what: "Non-essential analytics", ...yes(!!me.consents.analytics), href: "/settings#privacy" },
      { what: "Product news by email", ...yes(!!me.consents.product_mail), href: "/settings#privacy" },
    ] },
    { title: "Signing in", tab: "security", icon: "lock", rows: [
      { what: "Password", ...yes(me.has_password, "Set", "None yet (you sign in with a provider)"), href: "/settings#security" },
      { what: "Second factor", ...yes(!!me.totp_enabled_at, "On, with an authenticator app"), href: "/settings#security" },
      { what: "Connected logins", value: logins.length ? logins.join(", ") : "None", href: "/settings#security", ...(logins.length ? {} : { tone: "off" as const }) },
    ] },
    { title: "Notifications", tab: "notifications", icon: "bell", rows: noticeRows(notices) },
    { title: "Pantara Life", tab: "account", icon: "card", rows: card ? [
      { what: "Posted", ...yes(!!card.posted_at, "Yes: people can flip to it", "No: only you see it"), href: "/settings#cards" },
      ...SOCIAL_ITEMS.map((i) => ({ what: `Who sees “${i.label}”`, value: AUDIENCE_LABEL[audiences(card.shown)[i.key]], href: "/settings#cards" })),
    ] : [{ what: "Your card", value: "Not written yet", tone: "off" as const, href: "/settings#cards" }] },
    ...(company ? [{ title: `${company.name}'s record`, tab: "record", icon: "chart" as const, rows: [
      { what: "Listed in the company directory", ...yes(company.in_directory, "Yes", "No"), href: "/settings#company" },
      { what: "Who sees the Trust Score", value: cap(audienceWords(company.score_audience)), href: "/settings#trust" },
      { what: "What they see of it", value: company.score_detail === "full" ? "The score and how it is made" : "The score only", href: "/settings#trust" },
      { what: "Personal profiles shown with the record", ...yes(company.personal_profile_attached, "Yes", "No"), href: "/settings#record" },
      { what: "Count of who opened the record", ...yes(showViewers, "Shown to you"), href: "/settings#record" },
      // every field hidden from someone, in words; a field nobody hid is "everyone" and needs no row
      ...HIDEABLE_FIELDS.filter((f) => map && map[f] && map[f] !== "public").map((f) => ({ what: `${fieldWords(f)} shown to`, value: cap(audienceWords(map![f]!)), href: "/settings#record" })),
    ] }] : []),
  ];
  const count = groups.reduce((n, g) => n + g.rows.length, 0);
  return (
    <details id="preferences" className="group rounded-[28px] bg-surface scroll-mt-20">
      <summary className="flex items-center gap-4 cursor-pointer list-none px-5 md:px-6 py-4 min-h-16 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="grid place-items-center size-11 shrink-0 rounded-[14px] bg-sunk"><Icon name="sliders" /></span>
        <b className="flex-1 min-w-0 text-[15px] font-[650]">Your preferences, every one</b>
        <span className="hidden sm:inline text-[12.5px] text-ink-3 tabular-nums">{count} choices</span>
        <span className="inline-flex items-center h-9 px-4 rounded-full border border-line text-[13px] font-semibold"><span className="group-open:hidden">Show all</span><span className="hidden group-open:inline">Hide</span></span>
      </summary>
      {/* columns, not a grid: a short group does not leave a hole beside a long one */}
      <div className="columns-1 lg:columns-2 gap-4 px-4 md:px-6 pb-6">
        {groups.map((g) => {
          const c = hueVars(TILE_HUE[g.tab] ?? "open");
          return (
            <section key={g.title} aria-label={g.title} className="break-inside-avoid mb-4 rounded-[22px] border border-line overflow-hidden min-w-0">
              <div className="flex items-center gap-3 px-4 py-3" style={{ background: c.bg, color: c.ink }}>
                <Icon name={g.icon} size={17} />
                <h3 className="flex-1 text-[14px] font-bold tracking-[-0.01em]">{g.title}</h3>
                <a href={`#${g.tab}`} className="inline-flex items-center gap-1 text-[12.5px] font-semibold hover:underline">Open<span className="sr-only"> {g.title}</span><Icon name="arrow" size={14} /></a>
              </div>
              <ul>
                {g.rows.map((r) => (
                  <li key={r.what} className="border-t border-line-2 first:border-0">
                    <a href={r.href} className="group/row flex items-center gap-3 px-4 py-2.5 min-h-11 text-[13.5px] hover:bg-sunk">
                      <span className="flex-1 min-w-0 text-ink-2">{r.what}</span>
                      <Value r={r} />
                      <span aria-hidden className="text-ink-4 group-hover/row:text-ink-2 shrink-0"><Icon name="arrow" size={14} /></span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </details>
  );
}

/** A value said plainly; a yes or no as a small pill, so a column of them reads at a glance. */
function Value({ r }: { r: Row }) {
  if (!r.tone) return <span className="font-semibold text-right min-w-0 [overflow-wrap:anywhere]">{r.value}</span>;
  return <span className={`inline-flex items-center h-6 px-2.5 rounded-full text-[12px] font-bold text-right ${r.tone === "on" ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2"}`}>{r.value}</span>;
}

/** The notices in two words for the Overview tile: one way for all of them, or "Set per kind". */
export function noticeSummary(notices: { category: string; product: boolean; email: string }[]): { product: string; email: string; same: boolean } {
  const kinds = notices.filter((n) => n.category !== "security");
  const same = new Set(kinds.map((n) => `${n.product}|${n.email}`)).size <= 1;
  const n = kinds[0];
  if (!same || !n) return { product: kinds.some((k) => k.product) ? "Some kinds" : "Off", email: "Set per kind", same };
  return { product: n.product ? "Every kind" : "Off", email: ({ each: "Each time", digest: "Hourly digest", off: "Off" } as Record<string, string>)[n.email] ?? n.email, same };
}

/** One row a setting, not one row a kind: the kinds that share it are named together (most people never change them). */
function noticeRows(notices: { category: string; product: boolean; email: string }[]): Row[] {
  const say = (n: { product: boolean; email: string }) => `${n.product ? "In Pantara" : "Not in Pantara"}, ${EMAIL[n.email] ?? n.email}`;
  const by = new Map<string, string[]>();
  for (const n of notices) by.set(say(n), [...(by.get(say(n)) ?? []), CATEGORY_LABEL[n.category as keyof typeof CATEGORY_LABEL] ?? n.category]);
  if (by.size <= 1) return [{ what: "Every kind of notice", value: notices[0] ? say(notices[0]) : "In Pantara, an email each time", href: "/settings#notifications" }];
  const name = (kinds: string[]) => (kinds.length <= 2 ? kinds.join(" and ") : `${kinds.slice(0, 2).join(", ")} and ${kinds.length - 2} more`);
  return [...by].sort((a, z) => z[1].length - a[1].length).map(([value, kinds]) => ({ what: name(kinds), value, href: "/settings#notifications" }));
}
