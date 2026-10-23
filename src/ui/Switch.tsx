// A switch and a segmented choice, both native inputs underneath (a checkbox with role="switch", a radio group), so they post with any
// form, read right to a screen reader and need no script. Drawn in globals.css (.switch, .seg).
export function Switch({ label, className, ...p }: Omit<React.ComponentProps<"input">, "type" | "role"> & { label: string }) {
  return <input {...p} type="checkbox" role="switch" aria-label={label} className={`switch ${className ?? ""}`} />;
}

export function Choice({ label, name, value, options, disabled, required }: { label: string; name: string; value: string; options: { value: string; label: string }[]; disabled?: boolean; /** nothing chosen until someone chooses (a dispute decision) */ required?: boolean }) {
  return (
    <fieldset className="seg" disabled={disabled}>
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <label key={o.value}><input type="radio" name={name} value={o.value} defaultChecked={o.value === value} required={required} /><span>{o.label}</span></label>
      ))}
    </fieldset>
  );
}
