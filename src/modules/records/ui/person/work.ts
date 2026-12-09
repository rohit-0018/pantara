// What a person's profile reads off the record's confirmed work, already filtered by the record's own rules (records/queries recordFor):
// the companies their company worked for, each with how many jobs, and the work split by field for the bar over the list.

type Delivery = { poster_name: string; poster_handle: string; poster_face?: string | null; field_name: string; hue_room: string; hue_deep: string };

export type Client = { handle: string; name: string; face: string | null; jobs: number };
export type FieldShare = { name: string; room: string; deep: string; jobs: number; share: number };

/** The companies worked for, most jobs first, then by name. */
export function clientsOf(rows: readonly Delivery[]): Client[] {
  const by = new Map<string, Client>();
  for (const d of rows) {
    const c = by.get(d.poster_handle);
    if (c) c.jobs++;
    else by.set(d.poster_handle, { handle: d.poster_handle, name: d.poster_name, face: d.poster_face ?? null, jobs: 1 });
  }
  return [...by.values()].sort((a, b) => b.jobs - a.jobs || a.name.localeCompare(b.name));
}

/** The work by field, largest first; the shares add up to 1. */
export function fieldMix(rows: readonly Delivery[]): FieldShare[] {
  const by = new Map<string, FieldShare>();
  for (const d of rows) {
    const f = by.get(d.field_name);
    if (f) f.jobs++;
    else by.set(d.field_name, { name: d.field_name, room: d.hue_room, deep: d.hue_deep, jobs: 1, share: 0 });
  }
  const total = rows.length || 1;
  return [...by.values()].map((f) => ({ ...f, share: f.jobs / total })).sort((a, b) => b.jobs - a.jobs || a.name.localeCompare(b.name));
}
