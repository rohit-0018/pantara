// The company's mark on the Wire: its initials in a rounded square, as the app draws a company's mark everywhere (ui/CompanyMark and
// IdentitySquare: a 10px corner at 24px and over, scaled below so a small one never reads as a circle), no longer X's round avatar (user
// 2026-11-27: "rounded icons like in our app"), in the field's room when the post names a field. Its own file so the name's peek, drawn in
// the browser, can wear it without pulling the post's server code along.
export const markRadius = (size: number) => (size >= 24 ? 10 : Math.max(3, Math.round(size * 0.24)));

export function Monogram({ name, hue, size = 40 }: { name: string; hue?: { room: string; deep: string } | null; size?: number }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return <span aria-hidden className="grid place-items-center font-display font-[800] shrink-0" style={{ width: size, height: size, borderRadius: markRadius(size), fontSize: Math.round(size * 0.36), background: hue?.room ?? "var(--color-sunk)", color: hue?.deep ?? "var(--color-ink-2)" }}>{ini}</span>;
}
