// The switch catalogue (Checklist 43, design/49): every kind of thing that runs by itself, with its plain name and roughly how many
// credits it uses a month. The data and the sums are the kernel's (core/switch-credits), because the background handlers that start a
// switch's run live in other modules and ask its gate there; this is where the project's pages and the other switch builders read it.
// The daily brief, alerts and repeating plans store their own switches; they call switchCredits / creditsLineOf / markSwitchedOn /
// switchGate with their kind.
export {
  SWITCH_KINDS, SWITCHES, WEEKS_A_MONTH, WARN_AT, switchCredits, switchCreditsFor, creditPricesOf, creditsWords, creditStanding, creditsLineOf,
  markSwitchedOn, switchGate, pausedWords,
  type SwitchKind, type SwitchSpec, type SwitchCtx, type SwitchCredits, type CreditStanding, type CreditsLineData, type SwitchGate,
} from "@/core/switch-credits";

import { db } from "@/core/db/client";
import { creditsLineOf, creditStanding, monthOf, type CreditsLineData } from "@/core/switch-credits";

/** The credits line of a Rule on a project's page: a Rule uses none of its own; it reads the weekly checks. */
export const ruleCreditsLine = (companyId: string): Promise<CreditsLineData> => creditsLineOf(companyId, "rule");

/** The owner's top-up to-do (Checklist 43.3): a top-up asked for this month and not yet made, while credits are still low. */
export async function topUpToDo(companyId: string, now = new Date()): Promise<{ credits: number } | null> {
  const month = monthOf(now);
  const r = await db().selectFrom("company_credit_settings").select(["top_up_month", "top_up_credits"]).where("company_id", "=", companyId).executeTakeFirst();
  if (!r || r.top_up_month !== month) return null;
  const s = await creditStanding(db(), companyId, now);
  return s.over ? { credits: r.top_up_credits } : null; // topped up (by a bigger plan or an operator's grant): nothing left to do
}

