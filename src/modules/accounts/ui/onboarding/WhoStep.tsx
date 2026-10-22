import Link from "next/link";

const CHOICES = [
  {
    id: "me",
    href: "/start?step=me",
    title: "Work under your own name",
    desc: "Just you. You work and sign contracts as an individual. You can always set up a company later.",
    badge: "Individual",
  },
  {
    id: "company",
    href: "/start?step=company",
    title: "Set up a company",
    desc: "Trade under a registered business entity. Invite colleagues and assign roles once you are set up.",
    badge: "Company",
  },
  {
    id: "find",
    href: "/start?step=find",
    title: "Join a company already here",
    desc: "Find the company you work with on Pantara and send a join request directly to its owner.",
    badge: "Colleague",
  },
] as const;

export function WhoStep() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-3">
        {CHOICES.map((c) => (
          <Link
            key={c.id}
            href={c.href}
            className="group rounded-[20px] bg-sunk p-5 flex flex-col justify-between gap-4 transition-all hover:bg-brand-deep hover:text-oink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <div className="grid gap-2">
              <span className="inline-flex self-start rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] bg-surface text-ink group-hover:bg-brand group-hover:text-ink">
                {c.badge}
              </span>
              <h3 className="font-display font-[800] text-[18px] leading-tight">{c.title}</h3>
              <p className="text-[13px] text-ink-2 group-hover:text-oink-2 leading-normal">{c.desc}</p>
            </div>
            <span className="text-[13px] font-semibold underline group-hover:text-brand">Continue →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
