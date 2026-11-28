// A room's door in words and as a mark: how far the leaf stands open says how hard the door is (open wide, a bar, a vote, an
// invitation barely ajar). Static: the prototype swung it on scroll, which needs motion this app does not ship.
import { Field, Input, Select } from "@/ui/prim";
import { DOORS, DOOR_ASKS, type Params } from "../doors";
export { DOORS };

export const doorWord = (kind: string) => DOORS[kind]?.word ?? kind;
export const doorSpec = (kind: string, params: unknown): string => DOORS[kind]?.spec?.((params ?? {}) as Params) ?? "";

/** The door's kind and one input per thing any door asks for, all read from DOORS: the create form and Running the room draw the same. */
export function DoorFields({ fields, kind = "open", params = {}, hints = false }: { fields: { id: string; name: string }[]; kind?: string; params?: Params; hints?: boolean }) {
  return (
    <>
      <Field label="Door"><Select name="kind" defaultValue={kind}>{Object.entries(DOORS).map(([k, d]) => <option key={k} value={k}>{d.choose}</option>)}</Select></Field>
      {DOOR_ASKS.map((a) => {
        const on = Object.values(DOORS).find((d) => d.asks.some((x) => x.key === a.key))!;
        const label = `${a.label} (if ${on.choose})`;
        const now = params[a.key] ?? a.default;
        return a.type === "field"
          ? <Field key={a.key} label={label}><Select name={a.key} defaultValue={now === undefined ? "" : String(now)}><option value="">Choose a field</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
          : <Field key={a.key} label={label} hint={hints ? a.hint : undefined}><Input name={a.key} type="number" min={a.min} max={a.max} defaultValue={now === undefined ? undefined : String(now)} /></Field>;
      })}
    </>
  );
}

export function DoorMark({ kind, ink }: { kind: string; ink: string }) {
  const open = DOORS[kind]?.ajar ?? 0.5;
  // the drawing spans 1.6 to 10.3 plus the leaf (3.1 wide, scaled by how far it stands open): moved so its middle is the box's middle
  const shift = 7.5 - (1.6 + 10.3 + 3.1 * open) / 2;
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden style={{ overflow: "visible", flex: "none", transform: `translateX(${shift.toFixed(2)}px)` }}>
      <path d="M1.6 13.4V2.2A0.9 0.9 0 0 1 2.7 1.3l7.6 1.1v10.9Z" fill="none" stroke={ink} strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M10.3 2.4 13.4 1v13l-3.1-1.2Z" fill="none" stroke={ink} strokeWidth="1.1" strokeLinejoin="round" style={{ transform: `scaleX(${open})`, transformBox: "fill-box", transformOrigin: "left center" }} />
    </svg>
  );
}

/** A company's mark: its initials on white, ringed in the room's colour. Pantara has no pictures, so a name stands in for a face. */
export function Seat({ name, ring, ink, size = 34, className }: { name: string; ring: string; ink: string; size?: number; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
  return <span title={name} className={`grid place-items-center rounded-[9px] font-bold shrink-0 ${className ?? ""}`} style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: "#fff", color: ink, outline: `2px solid ${ring}` }}>{initials}</span>;
}
