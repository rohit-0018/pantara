// The one script a website piece may run (Rohit 2026-12-02: JavaScript is allowed "on the client side only"): Pantara's own fixed runtime, added when a page
// is served or downloaded, never stored, and allowed by its hash alone. The model writes no script; the sanitiser still drops every one.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SITE_SANDBOX } from "./sandbox";

/** The runtime's exact bytes. */
export const SITE_RUNTIME = readFileSync(join(process.cwd(), "src/core/engine/site-runtime/runtime.js"), "utf8");
/** The one hash that every policy lists: the header, the page's meta tag and the routes. */
export const RUNTIME_HASH = `'sha256-${createHash("sha256").update(SITE_RUNTIME, "utf8").digest("base64")}'`;

const POLICY = "img-src data:; style-src 'unsafe-inline'; font-src data:; form-action 'none'; connect-src 'none'; base-uri 'none'";
/** The page's own policy once the runtime is in it: nothing loads, nothing but the runtime runs. */
export const RUNTIME_META_CSP = `default-src 'none'; script-src ${RUNTIME_HASH}; ${POLICY}`;
/** The header policy of a served preview: the same, sandboxed with scripts only (no same origin, no forms, no top navigation, no popups). */
export const RUNTIME_HEADER_CSP = `default-src 'none'; script-src ${RUNTIME_HASH}; ${POLICY}; sandbox ${SITE_SANDBOX}; frame-ancestors 'self'`;

/** The page's name for the tab and for assistive tech (the sanitiser drops <title>): its h1, else its logo's alt, else its first words. */
function pageTitle(html: string): string {
  const body = html.slice(html.indexOf("<body"));
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(body)?.[1] ?? /<img\b[^>]*\balt="([^"]+)"/i.exec(body)?.[1] ?? body;
  const text = h1.replace(/<[^>]+>/g, " ").replace(/&(?:amp|lt|gt|quot|#\d+|#x[0-9a-f]+);/gi, " ").replace(/\s+/g, " ").trim().slice(0, 70);
  return (text || "Website").replace(/[<>&"]/g, "");
}
const META = /<meta http-equiv="Content-Security-Policy" content="[^"]*">/;

/** Pure: a stored page as it is served: the runtime before </body>, the meta policy with its hash, and the opening film's words held until it plays (with a 6 s failsafe in the kit, and shown at once with no script). */
export function withRuntime(html: string): string {
  if (!html.includes("</body>") || !META.test(html)) return html;
  let out = html.replace(META, `<meta http-equiv="Content-Security-Policy" content="${RUNTIME_META_CSP}">`);
  if (/class="[^"]*\bk-film-mark\b/.test(out)) {
    out = out.replace(/(<[a-z0-9]+\b[^>]*\bclass=")([^"]*\bk-film\b[^"]*)"/, (_, a: string, c: string) => `${a}${c} k-film-pre"`);
    out = out.replace("</head>", `<noscript><style>.k-film-pre>*{visibility:visible!important;animation:none!important}</style></noscript></head>`);
  }
  if (!/<title\b/i.test(out)) out = out.replace("</head>", () => `<title>${pageTitle(out)}</title></head>`);
  return out.replace("</body>", () => `<script>${SITE_RUNTIME}</script></body>`);
}
