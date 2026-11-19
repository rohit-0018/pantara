// The existing-business step of a new project (client call 2026-11-07, 01:37 and 10:15): allowed values, their words, and the facts the Studio reads. No server imports: the form uses it too.
import { z } from "zod";

const words = <K extends string>(o: Record<K, string>) => ({ keys: Object.keys(o) as [K, ...K[]], label: (k: K) => o[k] });

export const TYPE = words({ education: "Education", ecommerce: "Ecommerce", software: "Software", services: "Services", platform: "Platform", "brick-and-mortar": "Brick and mortar", events: "Events", other: "Other" });
/** Monthly revenue in the company's own currency, so the bands carry no symbol */
export const REVENUE = words({ "u50k": "Under 50k", "50-250k": "50k to 250k", "250-500k": "250k to 500k", "500k-1m": "500k to 1M", "1-5m": "1M to 5M", "5m+": "Over 5M" });
export const GOAL = words({ grow: "Grow revenue", launch: "Launch a new product", rebuild: "Migrate or rebuild", operations: "Fix operations", other: "Something else" });
export const TEAM = words({ solo: "Just me", "2-5": "2 to 5", "6-20": "6 to 20", "21-100": "21 to 100", "100+": "Over 100" });
export const TOOLS = words({ spreadsheets: "Spreadsheets", shopify: "Shopify", woocommerce: "WooCommerce", wordpress: "WordPress", squarespace: "Squarespace", stripe: "Stripe", hubspot: "HubSpot", salesforce: "Salesforce", notion: "Notion", quickbooks: "QuickBooks", xero: "Xero", mailchimp: "Mailchimp", slack: "Slack", custom: "Built in-house", none: "Nothing yet" });
const TypeKey = z.enum(TYPE.keys);
/** Which tools to offer for each type of business; every type may also write its own */
export const TOOLS_FOR: Record<z.infer<typeof TypeKey>, (typeof TOOLS.keys)[number][]> = {
  education: ["spreadsheets", "notion", "stripe", "mailchimp", "wordpress", "custom", "none"],
  ecommerce: ["shopify", "woocommerce", "squarespace", "stripe", "mailchimp", "quickbooks", "spreadsheets", "none"],
  software: ["stripe", "hubspot", "salesforce", "notion", "slack", "custom", "none"],
  services: ["spreadsheets", "hubspot", "quickbooks", "xero", "notion", "slack", "none"],
  platform: ["stripe", "hubspot", "notion", "slack", "custom", "none"],
  "brick-and-mortar": ["spreadsheets", "quickbooks", "xero", "mailchimp", "none"],
  events: ["spreadsheets", "stripe", "mailchimp", "notion", "slack", "none"],
  other: ["spreadsheets", "stripe", "hubspot", "notion", "quickbooks", "none"],
};

/** A bare domain is a site: https:// goes on, anything but http or https is refused */
const site = z.preprocess((v) => (typeof v === "string" && v.trim() && !/^[a-z][a-z0-9+.-]*:/i.test(v.trim()) ? `https://${v.trim()}` : v), z.string().trim().max(300).url().refine((u) => /^https?:\/\//i.test(u), "The website must start with http:// or https://"));
const optional = <T extends z.ZodTypeAny>(s: T) => z.preprocess((v) => (v === "" || v === null ? undefined : v), s.optional());

export const BusinessProfile = z.object({
  type: TypeKey,
  revenue: z.enum(REVENUE.keys),
  website: site,
  goal: z.enum(GOAL.keys),
  team: optional(z.enum(TEAM.keys)),
  roles: optional(z.string().trim().max(200)),
  audience: optional(z.string().trim().max(200)),
  tools: z.array(z.enum(TOOLS.keys)).max(8).default([]),
  toolsOther: optional(z.string().trim().max(120)),
});
export type BusinessProfile = z.infer<typeof BusinessProfile>;

/** What a stored profile says in words, for the project page and the Studio; unknown stored values are dropped */
export function profileFacts(raw: unknown): { label: string; value: string }[] {
  const p = BusinessProfile.safeParse(raw);
  if (!p.success) return [];
  const v = p.data;
  const rows: [string, string | undefined][] = [
    ["Type of business", TYPE.label(v.type)], ["Monthly revenue", REVENUE.label(v.revenue)], ["Website", v.website], ["Goal for this project", GOAL.label(v.goal)],
    ["Team today", v.team ? TEAM.label(v.team) : undefined], ["Roles covered", v.roles], ["Audience and main channels", v.audience],
    ["Tools today", [...v.tools.map(TOOLS.label), ...(v.toolsOther ? [v.toolsOther] : [])].join(", ") || undefined],
  ];
  return rows.flatMap(([label, value]) => (value ? [{ label, value }] : []));
}

const FREE_MAIL = /^(gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|icloud|me|aol|proton|protonmail|gmx|mail|zoho|yandex|qq)\./i;
/** The domain of a work email, for prefilling the website; none for a personal mailbox */
export const workDomain = (email: string) => { const d = email.split("@")[1]?.toLowerCase(); return d && !FREE_MAIL.test(d) && !d.endsWith(".test") ? d : undefined; };
