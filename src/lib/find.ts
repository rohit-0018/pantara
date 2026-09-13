import { MEMBERS, SOCIETIES, VENTURES } from "./seed";
import { SURFACES } from "./surfaces";

/* §INVENTED · ONE SEARCH FOR THE WHOLE PRODUCT
   ⌘K opened a list of seventeen places. Somebody reaching for ⌘K is usually
   after a person or a job, not a tab, and finding either was two navigations
   and a scroll. Now it finds places, people, rooms and ventures in one box, and
   a job code typed straight in resolves to that job — no index needed for the
   codes, because a code IS the address. */

export type Hit = { kind: "place" | "person" | "room" | "venture"; id: string; name: string; sub: string; href: string; icon: string };

/** Small enough to ship with every page: people, rooms and ventures. */
export function findIndex(): Hit[] {
  return [
    ...SURFACES.map((s) => ({ kind: "place" as const, id: s.slug, name: s.name, sub: s.plain, href: `/${s.slug}`, icon: s.icon })),
    ...MEMBERS.filter((m) => !m.removed).map((m) => ({
      kind: "person" as const, id: m.handle, name: m.name, sub: `@${m.handle} · ${m.location}`,
      href: `/record/${m.handle}`, icon: "record",
    })),
    ...SOCIETIES.map((s) => ({ kind: "room" as const, id: s.id, name: s.name, sub: s.blurb, href: `/society/${s.id}`, icon: "societies" })),
    ...VENTURES.map((v) => ({ kind: "venture" as const, id: v.id, name: v.name, sub: v.blurb, href: `/venture/${v.id}`, icon: "work" })),
  ];
}

export const CODE = /^[a-z]{2}-?\d{3,4}$/i;
export function codeHref(q: string) {
  const t = q.trim().toUpperCase().replace(/^([A-Z]{2})(\d)/, "$1-$2");
  return `/brick/${t}`;
}
