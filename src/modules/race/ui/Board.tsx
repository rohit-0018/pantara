import Link from "next/link";
import { Card, Meta, Pill, DemoMark } from "@/ui/prim";
import type { boards } from "../queries";

export type BoardRow = Awaited<ReturnType<typeof boards>>["height"][number];

export function Board({ title, rows, value }: { title: string; rows: BoardRow[]; value: (r: BoardRow) => string }) {
  return (
    <Card>
      <Meta>{title}</Meta>
      {rows.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">Nobody yet.</p> : <ol className="mt-2 grid gap-1 text-[13.5px] list-decimal pl-5">{rows.map((r) => <li key={r.id}><Link className="underline" href={`/record/${r.handle}`}>{r.name}</Link>{r.demo && <DemoMark />} · {value(r)}{r.face && <Pill className="ml-1">{r.face}</Pill>}</li>)}</ol>}
    </Card>
  );
}
