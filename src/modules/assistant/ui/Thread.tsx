import Link from "next/link";
import { Card, Pill } from "@/ui/prim";
import type { thread } from "../queries";

export function Turns({ t, tz }: { t: NonNullable<Awaited<ReturnType<typeof thread>>>; tz: string }) {
  return (
    <div className="grid gap-2">{t.turns.map((u) => (
      <Card key={u.id} tone={u.role === "member" ? "paper" : "sunk"} className="py-3 text-[13.5px]">
        <div className="text-[12px] text-ink-3">{u.role === "member" ? "You" : "Assistant"} · {new Date(u.created_at).toLocaleString("en-GB", { timeZone: tz, dateStyle: "medium", timeStyle: "short" })}{u.credits > 0 && <> · {u.credits} credit</>}</div>
        <p className="mt-1 whitespace-pre-wrap">{u.body}</p>
        {u.sources.length > 0 && <div className="mt-2 flex gap-1 flex-wrap text-[12px]">{u.sources.slice(0, 12).map((s, i) => <Link key={`${s.id}-${i}`} href={s.href}><Pill>{s.table} · {s.label}</Pill></Link>)}{u.sources.length > 12 && <span className="text-ink-3">+{u.sources.length - 12} more rows</span>}</div>}
      </Card>
    ))}</div>
  );
}
