import { env } from "@/core/env";
import { sitemapCompanies, sitemapJobs } from "@/modules/public/queries";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export async function GET() {
  const base = env().APP_URL;
  const fixed = ["/welcome", "/directory", "/market", "/promises", "/premium", "/help"];
  const [companies, jobs] = await Promise.all([sitemapCompanies(), sitemapJobs()]);
  const urls = [
    ...fixed.map((p) => `<url><loc>${esc(base + p)}</loc></url>`),
    ...companies.map((c) => `<url><loc>${esc(`${base}/record/${c.handle}`)}</loc><lastmod>${new Date(c.updated_at).toISOString().slice(0, 10)}</lastmod></url>`),
    ...jobs.map((j) => `<url><loc>${esc(`${base}/jobs/${j.code}`)}</loc><lastmod>${new Date(j.updated_at).toISOString().slice(0, 10)}</lastmod></url>`), // open public jobs read signed out (P5-8)
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
