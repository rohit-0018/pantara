"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { read, readAll, setPref, setPrefAll } from "@/modules/notifications/acts/read";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
import { viewer } from "@/core/session";
import { inbox } from "@/modules/notifications/queries";
import { fmtDate, fmtDateTime } from "@/core/when";
import { stateWord } from "@/ui/labels";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function readAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return read({ id: str(d, "id") }); }
export async function readAllAction(_: Outcome | null, __: FormData): Promise<Outcome> { opFrom(__); return readAll({}); }
export async function prefAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return setPref({ category: str(d, "category"), product: d.get("product") === "on", email: str(d, "email") });
}
export async function prefAllAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return setPrefAll({ product: d.get("product") === "on", email: str(d, "email") });
}

export type PeekNotice = { id: string; category: string; kind: string; label: string; title: string; body: string | null; company: string | null; unread: boolean; day: string; time: string; /** when, for how long ago */ at: string };

/** The rail's notifications peek: the person's newest notices, as the page lists them (still a member of the company each is for). */
export async function peekNotificationsAction(): Promise<PeekNotice[]> {
  const actor = await viewer();
  if (!actor) return [];
  const now = Date.now(); const today = fmtDate(now, actor.settings); const yesterday = fmtDate(now - 86400_000, actor.settings);
  return (await inbox(actor.personId, { limit: 40 })).map((n) => {
    const d = fmtDate(n.created_at, actor.settings);
    return { id: n.id, category: n.category, kind: n.kind, label: stateWord("category", n.category), title: n.title, body: n.body, company: n.company, unread: !n.read_at, at: new Date(n.created_at).toISOString(),
      day: d === today ? "Today" : d === yesterday ? "Yesterday" : d, time: fmtDateTime(n.created_at, actor.settings).split(", ").pop() ?? "" };
  });
}

/** Mark every notice read, from the peek. */
export async function peekReadAllAction(): Promise<Outcome> { return readAll({}); }
