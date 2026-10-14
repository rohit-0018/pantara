import { env } from "@/core/env";
import { sitemapCompanies } from "@/modules/public/queries";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export async function GET() {
  const base = env().APP_URL;
  const fixed = ["/welcome", "/directory", "/market", "/promises", "/help"];
  const companies = await sitemapCompanies();
  const urls = [
    ...fixed.map((p) => `<url><loc>${esc(base + p)}</loc></url>`),
    ...companies.map((c) => `<url><loc>${esc(`${base}/record/${c.handle}`)}</loc><lastmod>${new Date(c.updated_at).toISOString().slice(0, 10)}</lastmod></url>`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
