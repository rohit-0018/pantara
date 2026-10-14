import Link from "next/link";
import { directory, fieldCatalogue } from "@/modules/public/queries";
import { Room, Display, Lead, Card, Pill, Input, DemoMark } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";

export const metadata = { title: "Companies" };

export default async function Directory({ searchParams }: { searchParams: Promise<{ q?: string; field?: string }> }) {
  const sp = await searchParams;
  const [rows, fields] = await Promise.all([directory({ q: sp.q?.slice(0, 80), field: sp.field?.slice(0, 8) }), fieldCatalogue()]);
  const hue = Object.fromEntries(fields.map((f) => [f.id, f]));
  return (
    <div className="grid gap-6 pt-2">
      <Room>
        <Display>Companies</Display>
        <Lead className="mt-2">Every company that chose to be listed. What you see on a record was written by the people they worked with.</Lead>
        <form method="get" className="mt-4 flex gap-2 max-w-[520px]">
          <Input name="q" defaultValue={sp.q ?? ""} placeholder="Name, trade or place" maxLength={80} />
          {sp.field && <input type="hidden" name="field" value={sp.field} />}
          <button className="rounded-full bg-ink text-paper px-5 text-[13px] font-semibold" type="submit">Find</button>
        </form>
        <div className="mt-3 flex gap-1.5 flex-wrap">
          {fields.map((f) => <Link key={f.id} href={sp.field === f.id ? "/directory" : `/directory?field=${f.id}`}><Pill hue={{ room: f.hue_room, deep: f.hue_deep }} className={sp.field === f.id ? "ring-2 ring-ink" : ""}>{f.name}</Pill></Link>)}
        </div>
      </Room>
      {rows.length === 0 ? (
        <EmptyState title={sp.q || sp.field ? "No company matches" : "No companies listed yet"} what={sp.q || sp.field ? "Try fewer words, or clear the field." : "The directory fills as companies join and choose to be listed. Nothing here is generated."} next={{ label: "Be the first", href: "/join" }} />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {rows.map((c) => (
            <Link key={c.id} href={`/record/${c.handle}`} className="block">
              <Card className="h-full">
                <div className="font-display font-[800] text-[18px] tracking-[-0.02em]">{c.name}{c.demo && <DemoMark />}</div>
                <div className="text-[12.5px] text-ink-3">@{c.handle}{c.trade && ` · ${c.trade}`}{c.location && ` · ${c.location}`}</div>
                {c.description && <p className="text-[13px] text-ink-2 mt-2 line-clamp-3">{c.description}</p>}
                <div className="mt-3 flex gap-1 flex-wrap">{c.fields.map((id) => hue[id] && <Pill key={id} hue={{ room: hue[id].hue_room, deep: hue[id].hue_deep }}>{hue[id].name}</Pill>)}</div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
