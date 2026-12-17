// A project's brief by email (Checklist 39): its sections, each line a link to where it came from (item 61), then the project's page.
// Sent through the notification path, so the owner's mail setting for Projects holds and its footer says why it came.
import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";
import { escapeHtml as e, cleanText } from "@/core/text";
import { mailButton, mailHeading, mailShell, MAIL_INK } from "@/core/mail-html";
import { linesOf, SECTION_WORDS, type BriefSection } from "./briefs";

const base = () => env().APP_URL.replace(/\/$/, "");
const flat = (s: unknown, max: number) => { const t = cleanText(String(s ?? "")).replace(/[\r\n\t]+/g, " ").trim(); return t.length > max ? `${t.slice(0, max - 1)}…` : t; };
const path = (h: unknown) => (typeof h === "string" && /^\/[A-Za-z0-9/_#.-]*$/.test(h) ? h : "/projects");

registerTemplate("project-brief", (d) => {
  const lines = linesOf(d.lines), project = flat(d.project, 80), weekly = d.kind !== "daily";
  const name = weekly ? "Weekly brief" : "Daily brief";
  const sections = (Object.keys(SECTION_WORDS) as BriefSection[]).map((s) => ({ s, ls: lines.filter((l) => l.section === s) })).filter((x) => x.ls.length);
  const text = [`${name} · ${project}`, ...sections.flatMap(({ s, ls }) => ["", SECTION_WORDS[s], ...ls.map((l) => `• ${flat(l.text, 200)}\n  ${base()}${path(l.href)}`)]), "", `Open the project: ${base()}${path(d.href)}`].join("\n");
  const html = mailShell({
    title: `${name} · ${project}`, preheader: lines.slice(0, 2).map((l) => flat(l.text, 80)).join(" · "),
    body: sections.map(({ s, ls }) => mailHeading(SECTION_WORDS[s]) + `<ul style="margin:0 0 18px;padding:0 0 0 18px;font:14px/1.5 Helvetica,Arial,sans-serif;color:${MAIL_INK}">`
      + ls.map((l) => `<li style="margin:0 0 6px"><a href="${e(`${base()}${path(l.href)}`)}" style="color:${MAIL_INK}">${e(flat(l.text, 200))}</a></li>`).join("") + "</ul>").join("")
      + mailButton("Open the project", `${base()}${path(d.href)}`),
  });
  return { subject: `Pantara: ${name.toLowerCase()} for ${project}`, text, html };
});
