import { BRICKS, ACTIVE } from "@/lib/seed";
import { standingOf } from "@/lib/standing";
import { edges } from "@/lib/network";

export const dynamic = "force-dynamic";

export function GET() {
  const st = ACTIVE.map((m) => standingOf(m.handle)).sort((a, z) => z.delivered - a.delivered);
  return Response.json({
    bricks: BRICKS.length,
    settled: BRICKS.filter((b) => b.state === "settled").length,
    verified: BRICKS.filter((b) => b.state === "verified").length,
    open: BRICKS.filter((b) => b.state === "open").length,
    edges: edges().length,
    topDelivered: st.slice(0, 8).map((s) => [s.handle, s.delivered, s.distinctVerifiers, s.score]),
    withRecord: st.filter((s) => s.delivered > 0).length,
    over75: st.filter((s) => s.delivered >= 75).length,
    over125: st.filter((s) => s.delivered >= 125).length,
    over200: st.filter((s) => s.delivered >= 200).length,
  });
}
