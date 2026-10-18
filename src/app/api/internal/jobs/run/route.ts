import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { runOnce, tickSchedules } from "@/core/jobs";
import "@/registry/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** The Render cron job pantara-tick (per minute, render.yaml) or anything with the bearer. Drains due jobs for ≤50 s (design/10 §Jobs). */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const expect = Buffer.from(`Bearer ${env().CRON_SECRET}`); const got = Buffer.from(auth);
  if (got.length !== expect.length || !timingSafeEqual(got, expect)) return new NextResponse("Not found", { status: 404 });
  const scheduled = await tickSchedules();
  const ran = await runOnce(50_000, "cron");
  return NextResponse.json({ scheduled, ran });
}
