"use client";
import { useState } from "react";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { createCompanyAction } from "@/app/_actions/onboarding-who";

const SIZES = [
  { id: "Just me", label: "Just me" },
  { id: "2–10", label: "2–10" },
  { id: "11–50", label: "11–50" },
  { id: "51–200", label: "51–200" },
  { id: "200+", label: "200+" },
] as const;

export function CompanyStep() {
  const [handle, setHandle] = useState("");
  const [selectedSize, setSelectedSize] = useState<string>("Just me");
  const [notRegistered, setNotRegistered] = useState(false);
  const [regNum, setRegNum] = useState("");

  const handleToggleNotRegistered = (checked: boolean) => {
    setNotRegistered(checked);
    if (checked) {
      setRegNum("not registered yet");
    } else {
      setRegNum("");
    }
  };

  return (
    <ActForm action={createCompanyAction} submit="Create company" tone="dark" className="grid gap-5 max-w-[640px]">
      <input type="hidden" name="kind" value="company" />
      <input type="hidden" name="size" value={selectedSize} />

      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Company name" hint="Official or trading name of your business.">
          <Input name="name" required maxLength={120} placeholder="e.g. Dev Co Ltd" />
        </Field>
        <Field label="Company handle" hint={`Your public company page: pantara/record/${handle || "your-handle"}`}>
          <Input
            name="handle"
            required
            pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]"
            placeholder="e.g. dev-co"
            onInput={(e) => setHandle(e.currentTarget.value.trim().toLowerCase())}
          />
        </Field>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Where registered" hint="Jurisdiction of incorporation.">
          <Input name="registeredIn" maxLength={120} placeholder="e.g. United Kingdom" />
        </Field>
        <div className="grid gap-1.5">
          <Field label="Company number" hint="Official registration number or tax ID.">
            <Input
              name="registrationNumber"
              maxLength={120}
              value={regNum}
              disabled={notRegistered}
              placeholder="e.g. 12345678"
              onChange={(e) => setRegNum(e.currentTarget.value)}
            />
          </Field>
          <label className="flex items-center gap-2 text-[12.5px] text-ink-2 cursor-pointer mt-1">
            <input
              type="checkbox"
              checked={notRegistered}
              onChange={(e) => handleToggleNotRegistered(e.currentTarget.checked)}
              className="rounded border-line text-brand focus:ring-brand"
            />
            <span>Not registered yet</span>
          </label>
        </div>
      </div>

      <div className="grid gap-2">
        <span className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">
          Company size
        </span>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => {
            const isSel = selectedSize === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSize(s.id)}
                className={`rounded-full px-4 py-1.5 text-[13px] font-semibold border transition-all ${
                  isSel
                    ? "bg-ink text-surface border-ink"
                    : "bg-surface border-line text-ink hover:border-ink-3"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Website" hint="Must begin with https://">
          <Input name="website" type="url" maxLength={500} placeholder="https://example.com" />
        </Field>
        <Field label="Location" hint="Headquarters city.">
          <Input name="location" maxLength={120} placeholder="e.g. London" />
        </Field>
      </div>

      <Field label="What the company does" hint="Brief summary of your service or product.">
        <Input name="trade" maxLength={120} placeholder="e.g. Protocol Engineering" />
      </Field>
    </ActForm>
  );
}
