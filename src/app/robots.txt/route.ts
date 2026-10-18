import { env } from "@/core/env";

export const dynamic = "force-dynamic";

export function GET() {
  const prod = env().APP_ENV === "production";
  const body = prod
    ? `User-agent: *\nAllow: /\nDisallow: /settings\nDisallow: /api\nDisallow: /f/\nSitemap: ${env().APP_URL}/sitemap.xml\n` // the operator's address is not named to the world (26 C-29; SPEC L523): /ops answers 404 to anyone else and carries noindex
    : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
