// The one way My Work builds its own links: every query param the page reads survives a chip, a side switch or the export.
export type WorkParams = { state?: string; field?: string; with?: string; from?: string; to?: string; side?: string; band?: string };

export function workHref(sp: WorkParams, patch: Partial<WorkParams> = {}, base = "/work"): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}
