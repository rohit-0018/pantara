// What a Pantara AI result downloads as (client call 2026-11-24): the form it was made in, named for its title and version. Pure.
type Work = { title: string; version: number; html: string | null; svg: string | null; body: string | null };
export type Download = { name: string; type: string; body: string };

/** A file name from a title: letters, digits and dashes, at most 60, never empty. */
export const fileStem = (title: string) => title.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60).replace(/^-|-$/g, "") || "pantara-ai";

/** The result as a file: `as` picks a form it has; otherwise a site's page, else its drawing, else its text. Null when it has none. */
export function downloadOf(w: Work, as?: "html" | "svg" | "md"): Download | null {
  const stem = `${fileStem(w.title)}-v${w.version}`;
  const html = w.html ? { name: `${stem}.html`, type: "text/html; charset=utf-8", body: w.html } : null;
  const svg = w.svg ? { name: `${stem}.svg`, type: "image/svg+xml", body: w.svg } : null;
  const md = w.body?.trim() ? { name: `${stem}.md`, type: "text/markdown; charset=utf-8", body: `# ${w.title}\n\n${w.body.trim()}\n` } : null;
  if (as) return as === "html" ? html : as === "svg" ? svg : md;
  return html ?? svg ?? md;
}
