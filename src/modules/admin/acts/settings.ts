// admin.setPlatformText — words an operator publishes for members: today, the bank account a transfer is paid into (QA 2026-10-16, row 37).
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { sha256 } from "@/core/secret";

export const PLATFORM_TEXTS = {
  bank_details: { label: "Bank account for transfers", hint: "Shown to a payer who funds a hold by bank transfer, with the reference to quote. Account name, sort code, account number, IBAN as applicable." },
  usdc_address: { label: "USDC address for payments", hint: "Shown to a payer who funds a hold in USDC, with the memo to quote. Name the network and the address. Used when the host has no USDC_TREASURY_ADDRESS set." },
} as const;
export type PlatformTextKey = keyof typeof PLATFORM_TEXTS;

export const setPlatformText = defineAct({
  name: "admin.setPlatformText",
  input: z.object({ key: z.enum(["bank_details", "usdc_address"]), value: z.string().trim().max(1000) }),
  requires: "operator",
  async run({ input, actor, tx }) {
    may(actor, "operator", null);
    await tx.insertInto("settings_kv").values({ scope: "platform", key: input.key, value: JSON.stringify(input.value) })
      .onConflict((oc) => oc.columns(["scope", "key"]).doUpdateSet({ value: JSON.stringify(input.value), updated_at: new Date() })).execute();
    // the audit's subject is a uuid column; a platform text has no row id, so the platform itself (the nil uuid) is the subject and the key
    // rides in data. Passing the key as the id threw on every save: bank details could never be published (fault PT-GF8K78, 2026-10-16)
    // the audit table is immutable: it keeps that the text changed and a fingerprint, never the bank details or address themselves (26 Q-37)
    await audit(tx, actor, "admin.setPlatformText", "settings", "00000000-0000-0000-0000-000000000000", input.value ? "updated" : "cleared", { key: input.key, sha256: input.value ? sha256(input.value).slice(0, 16) : null });
    return did(input.value ? `${PLATFORM_TEXTS[input.key].label} saved; payers see it from now on.` : `${PLATFORM_TEXTS[input.key].label} cleared.`, { href: "/ops/settings" });
  },
});
