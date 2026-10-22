// One choice as a pill that ticks, the same look as the fields on the work step.
export function Tick({ name, value, label, on }: { name: string; value: string; label: string; on?: boolean }) {
  return (
    <label className="cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-[13.5px] font-semibold has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:checked]:border-transparent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
      <input type="checkbox" name={name} value={value} defaultChecked={on} className="sr-only" />{label}
    </label>
  );
}

export function Ticks({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
