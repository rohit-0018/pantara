// A website preview from the model rebuilt from an allowlist (user decision 2026-11-08): layout and text elements only, no script, no frame,
// no handler, no link out of the page, no load from anywhere. The page wraps it with a CSP that loads nothing, and shows it only in
// <iframe sandbox="" srcdoc>, so this is one wall of three.

import { RUNTIME_HEADER_CSP } from "./site-runtime";

export const HTML_MAX = 2_000_000; // a website with up to eight embedded photographs (owner 2026-12-02)
const VOID = new Set(["br", "hr", "img", "input", "meta", "wbr"]);
const KEEP = new Set(["header", "nav", "main", "section", "article", "aside", "footer", "h1", "h2", "h3", "h4", "h5", "h6", "p", "a", "ul", "ol", "li", "div", "span",
  "strong", "em", "b", "i", "u", "small", "mark", "br", "hr", "img", "figure", "figcaption", "blockquote", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption",
  "button", "label", "input", "select", "option", "textarea", "form", "fieldset", "legend", "dl", "dt", "dd", "time", "address", "sup", "sub", "wbr", "details", "summary"]);
/** Dropped with everything inside them; script, style and textarea content is raw text, so it is skipped to its own end tag. */
const RAW = new Set(["script", "style", "textarea", "title", "noscript", "xmp", "plaintext", "template", "iframe", "noembed", "noframes"]);
const ATTRS = new Set(["id", "class", "style", "href", "src", "alt", "title", "role", "type", "placeholder", "name", "value", "for", "colspan", "rowspan", "width", "height", "lang", "dir", "checked", "selected", "disabled", "open", "datetime", "rows", "cols", "aria-hidden", "aria-label", "aria-labelledby", "aria-current"]);
const CSP = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; form-action 'none'; base-uri 'none'";
/** The preview's own address (/studio/<plan>/ai/<work>/preview) is served under this, in place of the app's: nothing loads, nothing runs,
 *  it is sandboxed even opened on its own, and only the app's own pages may frame it. In a srcdoc frame "#menu" resolved against the page
 *  around it and blanked the frame (QA 2026-11-08); from its own address the anchors stay inside it. */
export const PREVIEW_CSP = RUNTIME_HEADER_CSP; // the runtime alone may run, by its hash (Rohit 2026-12-02); sandboxed with scripts only
export const PREVIEW_PATH = /^(\/studio\/[0-9a-f-]{36}\/ai\/[0-9a-f-]{36}\/preview|\/p\/[a-z0-9-]{1,60}\/[A-Za-z0-9]{12}\/site)$/; // a shared website too (studio.shareWork)

const TAG = /<(\/?)([A-Za-z][\w-]*)((?:\s+[A-Za-z_:][\w:.-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/y;
const ATTR = /([A-Za-z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const ENTITY = /&(?!(?:[a-zA-Z]{2,10}|#\d{1,6}|#x[0-9a-fA-F]{1,6});)/g;
const escAttr = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escText = (v: string) => v.replace(ENTITY, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const IMG = /^data:image\/(?:png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/;

/** CSS that can load nothing and run nothing: any url() but a data image, @import, expression() and behaviours go; no "<" can end the
 *  style block early and no backslash can spell a word past these checks. */
export function cleanCss(css: string): string {
  return css.replace(/[<\\]/g, "").replace(/@import[^;]*;?/gi, "").replace(/expression\s*\(|behaviou?r\s*:|-moz-binding|javascript:/gi, "")
    .replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (all, _q: string, u: string) => (IMG.test(u) ? all : "none"))
    .replace(/[^;{}]*:\/\/[^;{}]*/g, ""); // any address left, however it is spelt, goes with its declaration
}

function keepAttr(tag: string, key: string, value: string): boolean {
  if (key.startsWith("on") || !ATTRS.has(key)) return false;
  if (key === "name") return tag === "input" || tag === "select" || tag === "textarea"; // a name on an img or form would shadow document.getElementById and its kin
  if (key === "href") return /^#[\w-]*$/.test(value) || /^mailto:[\w.+-]+@[\w-]+(\.[\w-]+)+(\?(subject|body)=[\w%.+~-]*(&(amp;)?(subject|body)=[\w%.+~-]*)?)?$/i.test(value) || /^tel:\+?[\d\s().-]{5,24}$/.test(value); // sections of one document, or the enquiry the prompt asks for (QA 2026-12-03: every Enquire was dead)
  if (key === "src") return tag === "img" && IMG.test(value);
  if (key === "style") return !/url\s*\(|expression|javascript:|@import|behaviou?r|\\/i.test(value);
  if (key === "type") return /^(button|text|email|tel|number|checkbox|radio|search|date|submit|reset)$/i.test(value);
  return !/javascript:|data:|vbscript:/i.test(value);
}

/** Pure: the model's HTML → one safe document with its styles in the head under a CSP, or null when there is nothing left to show. */
export function sanitiseHtml(input: string | null | undefined): string | null {
  if (!input || input.length > HTML_MAX) return null;
  let src = input.replace(/<!--[\s\S]*?-->/g, "").replace(/<!doctype[^>]*>/gi, "").replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "");
  const styles: string[] = [];
  src = src.replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi, (_, css: string) => { styles.push(cleanCss(css)); return ""; });
  const out: string[] = []; const open: string[] = [];
  let i = 0;
  while (i < src.length) {
    const lt = src.indexOf("<", i);
    if (lt !== i) { out.push(escText(src.slice(i, lt < 0 ? src.length : lt))); i = lt < 0 ? src.length : lt; continue; }
    TAG.lastIndex = i;
    const m = TAG.exec(src);
    if (!m) { out.push("&lt;"); i++; continue; }
    i = TAG.lastIndex;
    const [, close, rawName, attrs] = m as unknown as [string, string, string, string];
    const name = rawName.toLowerCase();
    if (RAW.has(name) && !close) {
      const end = new RegExp(`</${name}\\s*>`, "ig"); end.lastIndex = i;
      const e = end.exec(src); i = e ? end.lastIndex : src.length; // the whole raw block goes, unread
      continue;
    }
    if (close) {
      const at = open.lastIndexOf(name);
      if (at < 0) continue; // a stray end tag
      while (open.length > at) out.push(`</${open.pop()}>`);
      continue;
    }
    if (!KEEP.has(name)) continue; // html, head, body, meta, link, object, embed, svg, video…: the tag goes, its text stays escaped
    const kept: string[] = [];
    for (const a of attrs.matchAll(ATTR)) {
      const key = a[1]!.toLowerCase(); const value = a[2] ?? a[3] ?? a[4] ?? "";
      if (keepAttr(name, key, value)) kept.push(a[2] === undefined && a[3] === undefined && a[4] === undefined ? key : `${key}="${escAttr(value)}"`);
    }
    if (name === "form") kept.push('action="#"'); // a form posts nowhere: the frame has no allow-forms either
    out.push(`<${name}${kept.length ? ` ${kept.join(" ")}` : ""}>`);
    if (!VOID.has(name)) open.push(name);
  }
  while (open.length) out.push(`</${open.pop()}>`);
  const body = out.join("").trim();
  if (!body.replace(/<[^>]+>/g, "").trim()) return null;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${CSP}"><style>${styles.join("\n")}</style></head><body>${body}</body></html>`;
}
