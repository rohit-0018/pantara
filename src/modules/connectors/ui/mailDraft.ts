// One draft behind both its chat card and its panel tab: what is typed in one shows in the other, and Send in either says Sent in both (owner 2026-12-05).
import { useState, useSyncExternalStore } from "react";
import type { Part } from "@/core/agent/turns";

type Mail = Extract<Part, { type: "mail" }>;
export type Draft = { to: string; subject: string; body: string; unshared: string[]; sent: string | null };

const drafts = new Map<string, Draft>();
const heard = new Set<() => void>();
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
const fresh = (m: Mail): Draft => ({ to: m.to.join(", "), subject: m.subject, body: m.body, unshared: [], sent: m.sent ? `Sent to ${m.to.join(", ")}.` : null });

export function setDraft(id: string, d: Partial<Draft>) {
  const was = drafts.get(id);
  if (!was) return;
  drafts.set(id, { ...was, ...d });
  heard.forEach((f) => f());
}
export const draftOf = (m: Mail) => { const d = drafts.get(m.id); if (!d || (m.sent && !d.sent)) drafts.set(m.id, d ? { ...d, sent: fresh(m).sent } : fresh(m)); return drafts.get(m.id)!; };

export function useDraft(m: Mail): Draft {
  const [first] = useState(() => fresh(m)); // the server keeps no drafts across requests
  return useSyncExternalStore(listen, () => draftOf(m), () => first);
}
/** Sent from this page, by either card. */
export const useSentHere = (ids: string[]) => useSyncExternalStore(listen, () => ids.some((id) => !!drafts.get(id)?.sent), () => false);
