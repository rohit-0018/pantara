// Branded HTML for mail: table layout, inline styles and hex colours only, so Gmail and Outlook draw it as designed (client call 2026-11-07).
import { escapeHtml as e } from "./text";

export const MAIL_INK = "#1b1420", MAIL_VIOLET = "#160c27", MAIL_BRAND = "#ff4d2e", MAIL_GREEN = "#12b76a", MAIL_LINE = "#e8e2e6", MAIL_SOFT = "#ffe9e3", MAIL_QUIET = "#6f6676", MAIL_PAPER = "#fbf9f7";
const FONT = "Helvetica,Arial,sans-serif";

/** The Mark as four table cells on ink-violet: no SVG or image, so no client strips it. */
const mark = () => {
  const sq = (c: string) => `<td width="9" height="9" bgcolor="${c}" style="width:9px;height:9px;font-size:0;line-height:0;border-radius:3px">&nbsp;</td>`;
  return `<table role="presentation" cellpadding="0" cellspacing="3" border="0" bgcolor="${MAIL_VIOLET}" style="background:${MAIL_VIOLET};border-radius:11px"><tr>${sq(MAIL_BRAND)}${sq("#413553")}</tr><tr>${sq("#413553")}${sq(MAIL_GREEN)}</tr></table>`;
};

/** Page, header with the Mark and wordmark, the title, then the body; `preheader` is the grey line an inbox shows beside the subject. */
export function mailShell(o: { title: string; preheader?: string; body: string }): string {
  return `<div style="background:${MAIL_PAPER};padding:24px 12px;font-family:${FONT};color:${MAIL_INK}">`
    + (o.preheader ? `<div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:${MAIL_PAPER}">${e(o.preheader)}</div>` : "")
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;margin:0 auto"><tr><td bgcolor="${MAIL_VIOLET}" style="background:${MAIL_VIOLET};border-radius:16px 16px 0 0;padding:18px 24px">`
    + `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td valign="middle">${mark()}</td><td valign="middle" style="padding-left:12px;font:700 13px ${FONT};letter-spacing:.14em;color:#ffffff">PANTARA</td></tr></table></td></tr>`
    + `<tr><td bgcolor="#ffffff" style="background:#ffffff;border-radius:0 0 16px 16px;padding:26px 24px 24px">`
    + `<h1 style="margin:0 0 18px;font:700 22px/1.3 ${FONT};color:${MAIL_VIOLET}">${e(o.title)}</h1>${o.body}</td></tr></table></div>`;
}

/** Key figures side by side; at most four, each a number over a label. */
export function statTiles(tiles: { value: string; label: string; tone?: "brand" | "green" }[]): string {
  const w = Math.floor(100 / Math.max(tiles.length, 1));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr>${tiles.map((t, i) =>
    `<td width="${w}%" valign="top" style="padding:${i ? "0 0 0 6px" : "0"}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${MAIL_PAPER}" style="background:${MAIL_PAPER};border:1px solid ${MAIL_LINE};border-radius:12px;padding:10px 6px">`
    + `<div style="font:700 24px/1.1 ${FONT};color:${t.tone === "green" ? "#0a6e40" : t.tone === "brand" ? "#a32c17" : MAIL_VIOLET}">${e(t.value)}</div>`
    + `<div style="margin-top:4px;font:11px/1.3 ${FONT};color:${MAIL_QUIET};word-break:normal;overflow-wrap:normal">${e(t.label)}</div></td></tr></table></td>`).join("")}</tr></table>`;
}

/** Horizontal bars as nested tables (a table survives where an <svg> is stripped); each bar is its share of the largest value. */
export function barChart(title: string, rows: { label: string; value: number; shown?: string; color?: string }[]): string {
  const max = Math.max(...rows.map((r) => r.value), 0);
  const line = (r: (typeof rows)[number]) => {
    const pct = max > 0 && r.value > 0 ? Math.max(3, Math.round((r.value / max) * 100)) : 0;
    const bar = pct ? `<td width="${pct}%" bgcolor="${r.color ?? MAIL_BRAND}" height="12" style="background:${r.color ?? MAIL_BRAND};height:12px;font-size:0;line-height:0;border-radius:0 6px 6px 0">&nbsp;</td><td width="${100 - pct}%" style="font-size:0;line-height:0">&nbsp;</td>`
      : `<td height="12" style="height:12px;font-size:0;line-height:0">&nbsp;</td>`;
    return `<tr><td width="34%" valign="middle" style="padding:5px 8px 5px 0;font:12px/1.3 ${FONT};color:#5c5265">${e(r.label)}</td>`
      + `<td valign="middle" style="padding:5px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${MAIL_SOFT}" style="background:#f1edf0;border-radius:0 6px 6px 0"><tr>${bar}</tr></table></td>`
      + `<td width="14%" align="right" valign="middle" style="padding:5px 0 5px 8px;font:600 12px ${FONT};color:${MAIL_INK};white-space:nowrap">${e(r.shown ?? String(r.value))}</td></tr>`;
  };
  return `<p style="margin:0 0 6px;font:700 13px ${FONT};color:${MAIL_VIOLET}">${e(title)}</p>`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px">${rows.map(line).join("")}</table>`;
}

export function mailButton(label: string, href: string): string {
  return `<p style="margin:6px 0 0"><a href="${e(href)}" style="display:inline-block;background:${MAIL_VIOLET};color:#ffffff;text-decoration:none;font:600 15px ${FONT};padding:12px 24px;border-radius:999px">${e(label)}</a></p>`;
}

export const mailHeading = (s: string) => `<p style="margin:0 0 6px;font:700 13px ${FONT};color:${MAIL_VIOLET}">${e(s)}</p>`;
