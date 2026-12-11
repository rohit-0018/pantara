// Back from Stripe's own pages after a company filled in its account (design/08 §A payee's Stripe account). The address proves nothing: the act
// asks Stripe whether the account can be paid.
import "@/registry/jobs"; // listeners must exist in the bundle that runs the act
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { viewer } from "@/core/session";
import { checkStripe } from "@/modules/money/acts/connect";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await viewer();
  if (actor) await checkStripe({}, { actor });
  return NextResponse.redirect(new URL(actor ? "/money?tab=payouts#payouts" : "/enter?to=%2Fmoney%3Ftab%3Dpayouts", env().APP_URL), 303);
}
