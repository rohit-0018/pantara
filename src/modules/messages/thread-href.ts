// The address of one thread page that keeps the side list's filters (archived, kind) while paging (review 23 R-9).
export type ThreadKeep = { archived?: boolean; kind?: string };

export function threadHref(id: string, keep: ThreadKeep = {}, before?: string | null): string {
  const q = new URLSearchParams();
  if (keep.archived) q.set("archived", "1");
  if (keep.kind) q.set("kind", keep.kind);
  if (before) q.set("before", before);
  const s = q.toString();
  return `/inbox/${id}${s ? `?${s}` : ""}`;
}
