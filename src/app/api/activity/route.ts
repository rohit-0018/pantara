// POST /api/activity — a page visit or a tracked click (design/41). The path becomes a route with no ids; a click must be one of the fixed
// names. The person is kept only with their analytics consent (core/activity). Always 204: a beacon is never an error on the page.
import { viewer, deviceFromRequest } from "@/core/session";
import { within } from "@/core/rate";
import { recordVisit, routeName, CLICKS } from "@/core/activity";

export const dynamic = "force-dynamic";
const NONE = () => new Response(null, { status: 204 });

export async function POST(req: Request) {
  const b = await req.json().catch(() => null) as { kind?: unknown; path?: unknown; name?: unknown; data?: unknown } | null;
  if (!b || (b.kind !== "page" && b.kind !== "click")) return NONE();
  const actor = await viewer().catch(() => null);
  const gate = await within("activity.beacon", actor?.personId ?? `ip:${(await deviceFromRequest()).ip ?? "unknown"}`);
  if (!gate.ok) return NONE();
  const who = actor ? { personId: actor.personId, companyId: actor.companyId ?? null } : null;
  if (b.kind === "page") {
    if (typeof b.path !== "string" || !b.path.startsWith("/") || b.path.startsWith("/ops")) return NONE();
    await recordVisit(who, "page", routeName(b.path));
    return NONE();
  }
  if (typeof b.name !== "string" || !(CLICKS as readonly string[]).includes(b.name)) return NONE();
  // a click's data: a few short words or numbers only (a model's name, a step number), never free text
  const raw = b.data && typeof b.data === "object" ? b.data as Record<string, unknown> : {};
  const data = Object.fromEntries(Object.entries(raw).slice(0, 4).filter(([k, v]) => /^[a-z_]{1,20}$/.test(k) && (typeof v === "number" || typeof v === "boolean" || (typeof v === "string" && v.length <= 60 && /^[\w .\/:-]*$/.test(v)))));
  await recordVisit(who, "click", b.name, data);
  return NONE();
}
