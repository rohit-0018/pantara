// The visibility-scan report mail: the site, its score, what passed and what to fix, drawn from the stored scan (client call 2026-11-07).
// Fixed after the call of 2026-11-24 (32:30, "please fix the email"): it named no site, set every finding in quotation marks as if
// someone else had said it, cut "schema.org" to "…", and drew a chart of the same two numbers the tiles above it already gave.
import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";
import { escapeHtml as e, cleanText } from "@/core/text";
import { mailButton, mailHeading, mailShell, statTiles, MAIL_QUIET } from "@/core/mail-html";

export type SeoMailFix = { says: string; fix: string | null };
const SHOWN = 8;
/** A finding in Pantara's own words, on one line and capped. It may carry a piece of the scanned site (its title), which only the member
 *  who asked for the scan receives: links with a scheme or www are still taken out, so nothing in the mail reads as a link to follow. */
const said = (s: unknown, max = 160) => {
  const flat = cleanText(String(s ?? "")).replace(/[\r\n\t\u2028\u2029]+/g, " ").replace(/\b(?:[a-z][a-z0-9+.-]*:\/\/|www\.)\S*/gi, "…").replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
};
/** The scanned site's host, as the scan stored it: letters, digits, dots and hyphens only, so it can sit in a subject. */
const hostOf = (v: unknown) => (typeof v === "string" && /^[a-z0-9.-]{1,253}$/i.test(v) ? v.toLowerCase() : null);

registerTemplate("seo-report", (d) => {
  const passed = Number(d.passed) || 0, failed = Number(d.failed) || 0, jobs = Number(d.jobs) || 0, score = Number(d.score) || 0;
  const fixes = ((d.fixes as SeoMailFix[] | undefined) ?? []).slice(0, SHOWN);
  const href = `${env().APP_URL}${typeof d.href === "string" && /^\/seo\/check\/[0-9a-f-]{36}$/.test(d.href) ? d.href : "/seo/site"}`;
  const site = hostOf(d.site);
  const subject = site ? `Pantara: ${site} scored ${score}/100 for visibility` : `Pantara: your visibility scan scored ${score}/100`;
  const text = [site ? `Your visibility scan of ${site}: ${score}/100.` : `Your visibility scan: ${score}/100.`, `${passed} checks passed, ${failed} to fix, ${jobs} proposed job${jobs === 1 ? "" : "s"}.`,
    ...(fixes.length ? ["", "To fix:", ...fixes.map((f) => `• ${said(f.says)}${f.fix ? ` Fix: ${said(f.fix)}` : ""}`)] : []), "", `Open the full report: ${href}`].join("\n");
  const html = mailShell({
    title: site ? `Your scan of ${site} is ready` : "Your visibility scan is ready", preheader: `${score}/100 · ${failed} to fix · ${jobs} proposed job${jobs === 1 ? "" : "s"}`,
    body: statTiles([{ value: `${score}/100`, label: "Visibility score", tone: score >= 70 ? "green" : "brand" }, { value: String(passed), label: "Checks passed", tone: "green" }, { value: String(failed), label: "To fix", tone: failed ? "brand" : undefined }, { value: String(jobs), label: "Proposed jobs" }])
      + (fixes.length ? mailHeading("What to fix first") + `<ul style="margin:0 0 20px;padding:0 0 0 18px;font:14px/1.5 Helvetica,Arial,sans-serif">${fixes.map((f) => `<li style="margin:0 0 6px">${e(said(f.says))}${f.fix ? `<br><span style="font-size:13px;color:${MAIL_QUIET}">${e(said(f.fix))}</span>` : ""}</li>`).join("")}</ul>` : "")
      + mailButton("Open the full report", href),
  });
  return { subject, text, html };
}, { footer: () => `You get this because you asked for a visibility scan on Pantara. Your mail settings are at ${env().APP_URL}/settings#notifications` });
