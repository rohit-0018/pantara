import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { runOnce, tickSchedules } from "@/core/jobs";
import "@/modules/accounts/jobs";
import "@/core/jobs-core";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Vercel Cron (per minute) or anything with the bearer. Drains due jobs for ≤50 s (design/10 §Jobs). */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  if (auth !== `Bearer ${env().CRON_SECRET}`) return new NextResponse("Not found", { status: 404 });
  const scheduled = await tickSchedules();
  const ran = await runOnce(50_000, "cron");
  return NextResponse.json({ scheduled, ran });
}
