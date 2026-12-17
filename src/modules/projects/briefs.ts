// Briefs and alerts (Checklist 38, 39, 61): the words, the periods and the switches' defaults, pure, so they are tested without a database.
// The lines are read in brief-queries.ts, written and sent by the background jobs in jobs.ts, and alerts are raised in events.ts.
export type BriefKind = "weekly" | "daily";
export type BriefSection = "results" | "money" | "next" | "links" | "changed" | "urgent";
/** One line of a brief: every line links to where it came from, a job, a made piece, a check, a pot (item 61). */
export type BriefLine = { section: BriefSection; text: string; href: string };

export const SECTION_WORDS: Record<BriefSection, string> = {
  results: "Results", money: "Money", next: "Next week", links: "People worth knowing", changed: "What changed", urgent: "Urgent",
};

export const ALERT_KINDS = ["job_late", "pot_80", "site_down", "rule_crossed", "cash_low", "review_low"] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];
/** Each alert's switch: its words, whether it is on before the owner touches it (item 38.3: "a few sensible alerts are on from the start"),
 *  and, for the two with no data source yet, what it waits on. Never evaluated against an invented figure. */
export const ALERTS: Record<AlertKind, { label: string; says: string; on: boolean; needs?: string }> = {
  job_late: { label: "A job running late", says: "its deadline passed and nothing is delivered", on: true },
  pot_80: { label: "A pot at 80%", says: "a budget pot has used 80% of its money", on: true },
  site_down: { label: "The website down", says: "the website check could not read the site", on: true },
  rule_crossed: { label: "A Rule crossed", says: "a Rule you set is crossed on its weekly check", on: true },
  cash_low: { label: "Cash below a line", says: "the money in the bank falls below the line you set", on: false, needs: "Needs Xero or QuickBooks connected" },
  review_low: { label: "A one-star review", says: "a customer leaves a one-star review", on: false, needs: "Needs Google reviews connected" },
};

export type AlertSetting = { kind: AlertKind; on: boolean; thresholdMinor: bigint | null; currency: string | null };
/** The owner's switches over the defaults: a kind the owner never touched reads as its default. */
export function alertSettings(rows: { kind: string; on: boolean; threshold_minor: string | bigint | null; currency: string | null }[]): AlertSetting[] {
  return ALERT_KINDS.map((kind) => {
    const r = rows.find((x) => x.kind === kind);
    return { kind, on: r ? r.on : ALERTS[kind].on, thresholdMinor: r?.threshold_minor == null ? null : BigInt(r.threshold_minor), currency: r?.currency ?? null };
  });
}

/** Is the cash line crossed? null while there is no cash figure to read: Pantara keeps no bank balance until an accounts connector exists,
 *  and a budget said in conversation (business_memory "money") is what the owner means to spend, not what is in the bank. */
export function cashCrossed(line: { thresholdMinor: bigint | null; currency: string | null }, cash: { minor: bigint; currency: string } | null): boolean | null {
  if (!cash || line.thresholdMinor === null || line.currency !== cash.currency) return null;
  return cash.minor < line.thresholdMinor;
}

const LONDON_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" });
/** The day a brief is for, as a UK owner reads the calendar: "2026-12-17". */
export const londonDay = (at: Date): string => LONDON_DAY.format(at);
/** The ISO week of the London day: "2026-W51". */
export function londonWeek(at: Date): string {
  const [y, m, d] = londonDay(at).split("-").map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d));
  const dow = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dow); // the Thursday of this week names its year
  const start = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((+t - +start) / 86_400_000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
export const periodFor = (kind: BriefKind, at: Date): string => (kind === "weekly" ? londonWeek(at) : londonDay(at));

/** A brief's lines, parsed from what was stored: anything malformed is dropped, never shown half. */
export function linesOf(raw: unknown): BriefLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((x) => {
    const l = x as Partial<BriefLine> | null;
    return l && typeof l.text === "string" && typeof l.href === "string" && l.href.startsWith("/") && l.section && l.section in SECTION_WORDS ? [{ section: l.section, text: l.text, href: l.href }] : [];
  });
}

/** The brief as plain text, for Telegram: each line with its link in full. */
export function briefText(o: { kind: BriefKind; project: string; lines: BriefLine[]; base: string }): string {
  const head = `${o.kind === "weekly" ? "Weekly brief" : "Daily brief"} · ${o.project}`;
  const parts: string[] = [head];
  for (const s of Object.keys(SECTION_WORDS) as BriefSection[]) {
    const ls = o.lines.filter((l) => l.section === s);
    if (ls.length) parts.push("", SECTION_WORDS[s], ...ls.map((l) => `• ${l.text}\n  ${o.base}${l.href}`));
  }
  return parts.join("\n").slice(0, 4000); // Telegram's message limit is 4096 characters
}

/** "late since Tuesday": how long a deadline has passed, in days. */
export const lateWords = (deadline: Date, now: Date): string => {
  const days = Math.floor((+now - +deadline) / 86_400_000);
  return days < 1 ? "due today and not delivered" : `${days} day${days === 1 ? "" : "s"} late`;
};
