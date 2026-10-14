import { env } from "@/core/env";

export const dynamic = "force-dynamic";

export function GET() {
  const prod = env().APP_ENV === "production";
  const body = prod
    ? `User-agent: *\nAllow: /\nDisallow: /ops\nDisallow: /settings\nDisallow: /api\nDisallow: /f/\nSitemap: ${env().APP_URL}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
