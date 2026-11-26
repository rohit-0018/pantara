// Words and colours the analytics cards share: counts with their noun, short money, the state colours, a job as a detail row.
import { fmt } from "@/core/money";
import type { fmtDate } from "@/core/when";
import { compact } from "@/ui/proto";
import type { ProjectAnalytics } from "../../analytics-queries";
import type { Row } from "./types";

export type Fmt = Parameters<typeof fmtDate>[1];
type A = ProjectAnalytics;
type J = A["jobs"][number];

export const S = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
export const short = (minor: bigint, currency: string) => { const c = compact(minor, currency, false, true); return `${c.negative ? "-" : ""}${c.symbol}${c.figure}${c.unit}`; };
export const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
export const studioOf = (a: Pick<A, "project">) => `/studio?project=${a.project.id}`;
export const C = { open: "var(--color-open)", held: "var(--color-held)", closed: "var(--color-verified)", wait: "var(--color-ink-4)", stop: "var(--color-mute)", brand: "var(--color-brand)", team: "var(--color-ink-3)" };
const STATE: Record<string, string> = { open: "Open", accepted: "Taken", delivered: "Delivered", disputed: "Disputed", confirmed: "Both ticked", paid: "Settled", withdrawn: "Withdrawn", expired: "Expired", handed_back: "Handed back" };
export const stateWord = (s: string | null) => (s ? STATE[s] ?? s : "Not posted");
export const LINK: Record<string, { title: string; color: string }> = { done: { title: "Closed", color: C.closed }, running: { title: "In hand", color: C.held }, open: { title: "Ready", color: C.open }, blocked: { title: "Waiting", color: C.wait }, ended: { title: "Stopped", color: C.stop } };
export const jobRow = (j: J, value?: string): Row => ({ label: j.title, /* the title alone; the code is in the link (2026-11-25) */ sub: `${j.fieldName} · ${stateWord(j.state)}`, value: value ?? fmt(j.price, j.currency), color: j.solid, href: `/jobs/${j.code}` });
