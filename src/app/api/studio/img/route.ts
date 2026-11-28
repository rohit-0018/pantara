// GET /api/studio/img?u=&s= — a picture on a result card (design/34 cycle 7): only an address the Studio signed (show_results), only for a
// signed-in member, fetched from a public address (seo/analyse fetchPublic: pinned, every redirect judged), 3 MB at most, and served only
// when its bytes are a JPEG, PNG, WebP or GIF (never SVG). Nothing is kept; the browser may keep it a day.
import { viewer } from "@/core/session";
import { signedBy } from "@/core/secret";
import { imageType } from "@/core/documents";
import { fetchPublic } from "@/modules/seo/analyse";

export const dynamic = "force-dynamic";
const none = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } });

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const u = q.get("u") ?? "", s = q.get("s") ?? "";
  if (!u || !s || !signedBy("img", u, s)) return none(403);
  if (!(await viewer())) return none(401);
  try {
    const r = await fetchPublic(u, { max: 3_000_000, accept: "image/avif,image/webp,image/png,image/jpeg,image/gif;q=0.9,*/*;q=0.1" });
    if (r.status >= 400) return none(404);
    const type = imageType(new Uint8Array(r.body));
    if (!type) return none(415);
    return new Response(new Uint8Array(r.body), { status: 200, headers: { "content-type": type, "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
  } catch { return none(404); }
}
