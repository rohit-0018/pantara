// A confirmed job between the pair supersedes the vouch: the dotted line becomes solid (SPEC §Vouches · 8, U6).
import { onEvent } from "@/core/events";

onEvent("job.confirmed", "vouches.supersede", async (e, tx) => {
  const d = (e.data ?? {}) as { posterCompanyId?: string; holderCompanyId?: string };
  if (!d.posterCompanyId || !d.holderCompanyId) return;
  await tx.updateTable("vouches").set({ state: "superseded", ended_at: new Date() }).where("state", "=", "confirmed")
    .where((eb) => eb.or([
      eb.and([eb("from_company_id", "=", d.posterCompanyId!), eb("to_company_id", "=", d.holderCompanyId!)]),
      eb.and([eb("from_company_id", "=", d.holderCompanyId!), eb("to_company_id", "=", d.posterCompanyId!)]),
    ])).execute();
});
