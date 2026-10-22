"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const CHOICES = [
  {
    id: "me",
    href: "/start?step=me",
    title: "Just me",
    desc: "You'll work and get paid as yourself.",
  },
  {
    id: "company",
    href: "/start?step=company",
    title: "A company, I'm setting it up on Pantara",
    desc: "You'll be its owner. You can add colleagues later, each with their own login.",
  },
  {
    id: "find",
    href: "/start?step=find",
    title: "A company that's already on Pantara",
    desc: "Ask whoever runs it to add you. Your own account stays yours.",
  },
] as const;

export function WhoStep() {
  const [selected, setSelected] = useState<(typeof CHOICES)[number]["id"]>("me");
  const router = useRouter();

  const current = CHOICES.find((c) => c.id === selected) ?? CHOICES[0]!;

  const handleNext = () => {
    router.push(current.href);
  };

  return (
    <div className="grid gap-6 max-w-[620px]">
      <fieldset className="grid gap-3 border-0 p-0 m-0">
        <legend className="sr-only">Choose who you are on Pantara</legend>
        {CHOICES.map((c) => {
          const isSelected = selected === c.id;
          return (
            <label
              key={c.id}
              htmlFor={`who-choice-${c.id}`}
              className={`flex items-start gap-3.5 rounded-[18px] p-5 text-left transition-all cursor-pointer select-none bg-surface border ${
                isSelected
                  ? "border-ink ring-1 ring-ink shadow-sm"
                  : "border-line hover:border-ink-3"
              }`}
            >
              <input
                type="radio"
                id={`who-choice-${c.id}`}
                name="whoChoice"
                value={c.id}
                checked={isSelected}
                onChange={() => setSelected(c.id)}
                className="mt-1 h-4 w-4 text-ink border-line focus:ring-ink"
              />
              <div>
                <span className="block font-display font-[700] text-[16.5px] leading-snug text-ink mb-1">
                  {c.title}
                </span>
                <span className="block text-[13.5px] text-ink-2 leading-relaxed">
                  {c.desc}
                </span>
              </div>
            </label>
          );
        })}
      </fieldset>

      <div>
        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center justify-center rounded-full px-6 py-2.5 text-[14px] font-semibold bg-ink text-surface hover:opacity-90 active:scale-[0.99] transition-all shadow-sm"
        >
          Next
        </button>
      </div>
    </div>
  );
}

