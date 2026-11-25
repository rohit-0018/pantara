// A company's mark in a list: its own logo when it has set one, else its identity square (the deterministic stamp from the handle).
// The name is always said beside it; the mark is decoration, so the image carries no alt text of its own.
import { IdentitySquare } from "./IdentitySquare";

export function CompanyMark({ handle, logo, size = 18 }: { handle: string; /** companies.logo_file_id, when set */ logo?: string | null; size?: number }) {
  if (!logo) return <IdentitySquare handle={handle} size={size} />;
  // eslint-disable-next-line @next/next/no-img-element -- served by our own /f route with visibility applied, as the record's Hero does
  return <img src={`/f/${logo}`} alt="" width={size} height={size} loading="lazy" decoding="async" className="shrink-0 object-cover bg-surface" style={{ width: size, height: size, borderRadius: size >= 24 ? 10 : Math.max(3, Math.round(size * 0.24)) /* an identity square's own corner (IdentitySquare) */ }} />;
}
