import Link from "next/link";

type Bar = { label: string; value: number; hue: string; href?: string };

/** Bars on one baseline, each in its field's hue with its count above and its label a door below; they grow in from the floor. */
export function FieldBars({ items }: { items: Bar[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="home-bars" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((it, i) => {
        const cap = <><span className="home-bar-n">{it.value}</span><span className="home-bar-col"><i style={{ height: `${Math.max(6, (it.value / max) * 100)}%`, background: it.hue, animationDelay: `${i * 50}ms` }} /></span><span className="home-bar-l">{it.label}</span></>;
        return <li key={it.label}>{it.href ? <Link href={it.href} aria-label={`${it.label}: ${it.value} open`}>{cap}</Link> : <div>{cap}</div>}</li>;
      })}
    </ul>
  );
}

/** One column per week, empty weeks a faint tick: a thin market reads as thin instead of a lone spike. */
export function WeekStrip({ weeks, label }: { weeks: (number | null)[]; label: string }) {
  const max = Math.max(1, ...weeks.map((w) => w ?? 0));
  return (
    <div role="img" aria-label={label} className="home-weeks">
      {weeks.map((w, i) => <span key={i} className={w === null ? "is-empty" : undefined}><i style={{ height: w === null ? undefined : `${Math.max(8, (w / max) * 100)}%`, animationDelay: `${i * 18}ms` }} /></span>)}
    </div>
  );
}
