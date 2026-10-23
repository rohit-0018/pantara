// "All four shown once on the end screen to correct" (Kirill 2026-10-21, stage 3): country, contract law, currency, timezone
import Link from "next/link";
import { detailsOf } from "@/modules/accounts/queries";
import { CONTRACT_LAWS, type ContractLaw } from "@/modules/accounts/schema";

export async function CheckDetails({ personId }: { personId: string }) {
  const p = await detailsOf(personId);
  const rows = [
    ["Country", p.country ?? "Not chosen yet", "/start?step=me"],
    ["Law for contracts", p.contract_law ? CONTRACT_LAWS[p.contract_law as ContractLaw] ?? p.contract_law : "Not chosen yet", "/start?step=me"],
    ["Currency", p.currency, "/settings#display"],
    ["Timezone", p.timezone.replace(/_/g, " "), "/settings#display"],
  ] as const;
  return (
    <section aria-labelledby="check-details" className="rounded-[14px] bg-sunk px-4 py-3 grid gap-2">
      <h2 id="check-details" className="font-semibold text-[14px]">Check your details</h2>
      <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[13.5px]">
        {rows.map(([label, value, href]) => (
          <div key={label} className="flex items-baseline gap-2">
            <dt className="text-ink-3">{label}</dt><dd className="font-semibold flex-1 flex gap-2">{value}<Link href={href} className="ml-auto underline text-ink-2 font-normal">Change</Link></dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
