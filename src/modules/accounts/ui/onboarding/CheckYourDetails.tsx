import Link from "next/link";

type Props = {
  country?: string | null;
  contractLaw?: string | null;
  currency?: string | null;
  timezone?: string | null;
  editHref?: string;
};

export function CheckYourDetails({
  country,
  contractLaw,
  currency,
  timezone,
  editHref = "/start?step=me",
}: Props) {
  const items = [
    { label: "Country", value: country || "Not specified" },
    { label: "Contract law", value: contractLaw || "Not specified" },
    { label: "Currency", value: currency || "GBP" },
    { label: "Timezone", value: timezone || "UTC" },
  ];

  return (
    <div className="rounded-[18px] bg-sunk/60 border border-line p-5 grid gap-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="font-display font-[700] text-[16px] text-ink">
            Check your details
          </h3>
          <p className="text-[13px] text-ink-2 mt-0.5">
            The legal jurisdiction, currency and timezone your contracts and account answer to.
          </p>
        </div>
        <Link
          href={editHref}
          className="text-[13px] font-semibold text-ink underline hover:text-brand"
        >
          Edit details
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
        {items.map((it) => (
          <div
            key={it.label}
            className="rounded-[14px] bg-surface p-3.5 border border-line/60"
          >
            <span className="text-[11px] uppercase tracking-[0.08em] font-bold text-ink-3 block mb-1">
              {it.label}
            </span>
            <span className="font-display font-[600] text-[14.5px] text-ink block truncate">
              {it.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
