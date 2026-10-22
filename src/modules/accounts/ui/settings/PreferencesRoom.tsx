// Settings · Your preferences (client call 2026-10-19, item 18: "view your preferences across the board, across the platform"): every
// choice this person and their company made, wherever it lives, read in one list in plain words, each with the one link that changes it.
// Read only: the controls stay where they are, so there is still one place to change each thing and nothing can disagree. Since the
// revamp (2026-10-22) it folds under the Overview tiles: the tiles say the few that matter, this says every one.
import { HIDEABLE_FIELDS, audienceWords, fieldWords, type VisibilityMap } from "@/core/visibility";
import { CATEGORY_LABEL } from "@/modules/notifications/schema";
import { Icon } from "@/ui/icons";
import { AUDIENCE_LABEL, audiences, SOCIAL_ITEMS } from "../../cards";

type Row = { what: string; value: string; href: string };
type Group = { title: string; rows: Row[] };

const RULE: Record<string, string> = { anyone: "Anyone on Pantara", worked_with: "Only companies you have worked with", nobody: "Nobody" };
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const EMAIL: Record<string, string> = { each: "an email each time", digest: "an hourly digest", off: "no email" };

export function PreferencesRoom({ me, notices, company, map, card, showViewers, logins }: {
  me: { timezone: string; currency: string; date_format: string; contact_rule: string; totp_enabled_at: Date | null; has_password: boolean; consents: Record<string, boolean> };
  notices: { category: string; product: boolean; email: string }[];
  company: { name: string; in_directory: boolean; score_audience: string; score_detail: string; personal_profile_attached: boolean } | null;
  map: VisibilityMap | null;
  card: { shown: unknown; posted_at: Date | null } | null;
  showViewers: boolean;
  logins: string[];
}) {
  const groups: Group[] = [
    { title: "How things are shown to you", rows: [
      { what: "Timezone", value: me.timezone, href: "/settings#account" },
      { what: "Currency: what you post in, and figures are also said in", value: me.currency, href: "/settings#account" },
      { what: "Date format", value: me.date_format, href: "/settings#account" },
    ] },
    { title: "Who may reach you", rows: [
      { what: "Who may write to you", value: RULE[me.contact_rule] ?? me.contact_rule, href: "/settings#privacy" },
      { what: "Non-essential analytics", value: me.consents.analytics ? "On" : "Off", href: "/settings#privacy" },
      { what: "Product news by email", value: me.consents.product_mail ? "On" : "Off", href: "/settings#privacy" },
    ] },
    { title: "Notifications", rows: noticeRows(notices) },
    { title: "Signing in", rows: [
      { what: "Password", value: me.has_password ? "Set" : "None yet (you sign in with a provider)", href: "/settings#security" },
      { what: "Second factor", value: me.totp_enabled_at ? "On, with an authenticator app" : "Off", href: "/settings#security" },
      { what: "Connected logins", value: logins.length ? logins.join(", ") : "None", href: "/settings#security" },
    ] },
    { title: "Your social card", rows: card ? [
      { what: "Posted", value: card.posted_at ? "Yes: people can flip to it" : "No: only you see it", href: "/settings#cards" },
      ...SOCIAL_ITEMS.map((i) => ({ what: `Who sees “${i.label}”`, value: AUDIENCE_LABEL[audiences(card.shown)[i.key]], href: "/settings#cards" })),
    ] : [{ what: "Social card", value: "Not written yet", href: "/settings#cards" }] },
    ...(company ? [{ title: `${company.name}'s record`, rows: [
      { what: "Listed in the company directory", value: company.in_directory ? "Yes" : "No", href: "/settings#company" },
      { what: "Who sees the Trust Score", value: cap(audienceWords(company.score_audience)), href: "/settings#trust" },
      { what: "What they see of it", value: company.score_detail === "full" ? "The score and how it is made" : "The score only", href: "/settings#trust" },
      { what: "Personal profiles shown with the record", value: company.personal_profile_attached ? "Yes" : "No", href: "/settings#record" },
      { what: "Count of who opened the record", value: showViewers ? "Shown to you" : "Off", href: "/settings#record" },
      // every field hidden from someone, in words; a field nobody hid is "everyone" and needs no row
      ...HIDEABLE_FIELDS.filter((f) => map && map[f] && map[f] !== "public").map((f) => ({ what: `${fieldWords(f)} shown to`, value: cap(audienceWords(map![f]!)), href: "/settings#record" })),
    ] }] : []),
  ];
  return (
    <details id="preferences" className="group rounded-[28px] bg-surface scroll-mt-20">
      <summary className="flex items-center justify-between gap-3 cursor-pointer list-none px-6 py-4 min-h-14 [&::-webkit-details-marker]:hidden">
        <span className="grid gap-0.5"><b className="text-[15px] font-[650]">Your preferences, every one</b><span className="text-[13px] text-ink-2">Every choice you have made across Pantara, in one list. Each one changes where its link goes.</span></span>
        <span aria-hidden className="text-ink-2 transition-transform group-open:rotate-90"><Icon name="arrow" /></span>
      </summary>
      <div className="grid md:grid-cols-2 gap-4 items-start px-6 pb-6">
        {groups.map((g) => (
          <section key={g.title} className="rounded-[20px] border border-line p-4 grid gap-2 min-w-0" aria-label={g.title}>
            <h3 className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">{g.title}</h3>
            <dl className="grid gap-1.5">
              {g.rows.map((r) => (
                <div key={r.what} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 items-baseline text-[13.5px]">
                  <dt className="text-ink-2 min-w-0">{r.what}</dt>
                  <dd className="text-right"><b className="font-semibold">{r.value}</b> <a href={r.href} className="text-[12px] underline text-ink-2 whitespace-nowrap">Change</a></dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </details>
  );
}

/** The notices in two words for the Overview tile: one way for all of them, or "Set per kind". */
export function noticeSummary(notices: { category: string; product: boolean; email: string }[]): { product: string; email: string; same: boolean } {
  const kinds = notices.filter((n) => n.category !== "security");
  const same = new Set(kinds.map((n) => `${n.product}|${n.email}`)).size <= 1;
  const n = kinds[0];
  if (!same || !n) return { product: kinds.some((k) => k.product) ? "Some kinds" : "Off", email: "Set per kind", same };
  return { product: n.product ? "Every kind" : "Off", email: ({ each: "Each time", digest: "Hourly digest", off: "Off" } as Record<string, string>)[n.email] ?? n.email, same };
}

/** Said once when every kind of notice is set the same (most people never change them), else one row a kind. */
function noticeRows(notices: { category: string; product: boolean; email: string }[]): Row[] {
  const say = (n: { product: boolean; email: string }) => `${n.product ? "In Pantara" : "Not in Pantara"}, ${EMAIL[n.email] ?? n.email}`;
  const all = new Set(notices.map(say));
  if (all.size <= 1) return [{ what: "Every kind of notice", value: notices[0] ? say(notices[0]) : "In Pantara, an email each time", href: "/settings#notifications" }];
  return notices.map((n) => ({ what: CATEGORY_LABEL[n.category as keyof typeof CATEGORY_LABEL] ?? n.category, value: say(n), href: "/settings#notifications" }));
}
