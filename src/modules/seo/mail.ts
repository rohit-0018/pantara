// The visibility-scan report mail: score, what passed and what to fix, drawn from the stored scan (client call 2026-11-07).
import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";
import { escapeHtml as e, quoteForMail } from "@/core/text";
import { barChart, mailButton, mailHeading, mailShell, statTiles, MAIL_GREEN, MAIL_BRAND, MAIL_QUIET } from "@/core/mail-html";

export type SeoMailFix = { says: string; fix: string | null };
const SHOWN = 8;

registerTemplate("seo-report", (d) => {
  const passed = Number(d.passed) || 0, failed = Number(d.failed) || 0, jobs = Number(d.jobs) || 0, score = Number(d.score) || 0;
  const fixes = ((d.fixes as SeoMailFix[] | undefined) ?? []).slice(0, SHOWN);
  const href = `${env().APP_URL}/seo/site`;
  const subject = `Pantara: your visibility scan scored ${score}/100`;
  const text = [`Your visibility scan: ${score}/100.`, `${passed} checks passed, ${failed} to fix, ${jobs} proposed job${jobs === 1 ? "" : "s"}.`,
    ...(fixes.length ? ["", "To fix:", ...fixes.map((f) => `• ${quoteForMail(f.says, 160)}${f.fix ? ` — ${quoteForMail(f.fix, 160)}` : ""}`)] : []), "", `Open the full report: ${href}`].join("\n");
  const html = mailShell({
    title: "Your visibility scan is ready", preheader: `${score}/100 · ${failed} to fix · ${jobs} proposed job${jobs === 1 ? "" : "s"}`,
    body: statTiles([{ value: `${score}/100`, label: "Visibility score", tone: score >= 70 ? "green" : "brand" }, { value: String(passed), label: "Checks passed", tone: "green" }, { value: String(failed), label: "To fix", tone: failed ? "brand" : undefined }, { value: String(jobs), label: "Proposed jobs" }])
      + barChart("Checks", [{ label: "Passed", value: passed, color: MAIL_GREEN }, { label: "To fix", value: failed, color: MAIL_BRAND }])
      + (fixes.length ? mailHeading("What to fix first") + `<ul style="margin:0 0 20px;padding:0 0 0 18px;font:14px/1.5 Helvetica,Arial,sans-serif">${fixes.map((f) => `<li style="margin:0 0 6px">${e(quoteForMail(f.says, 160))}${f.fix ? `<br><span style="font-size:13px;color:${MAIL_QUIET}">${e(quoteForMail(f.fix, 160))}</span>` : ""}</li>`).join("")}</ul>` : "")
      + mailButton("Open the full report", href),
  });
  return { subject, text, html };
}, { footer: () => `You get this because you asked for a visibility scan on Pantara. Your mail settings are at ${env().APP_URL}/settings#notifications` });
