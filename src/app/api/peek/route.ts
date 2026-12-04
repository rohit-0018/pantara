// GET /api/peek?c=<company id> — what a name's card on the Wire adds when it opens (the owner 2026-12-04: "can we show any mutuals and
// followers here"): how many companies follow it, and the companies the reader's company and it have both worked with, by the same
// reads the record page uses (records followOf, network mutualsWith). Asked only when a card opens, so the list itself stays one read.
// Followers are public on a record already; mutuals name only listed companies and count the rest, as the record does.
import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { followOf } from "@/modules/records/record-queries";
import { mutualsWith } from "@/modules/network/queries";
import { onWireFor } from "@/modules/feed/queries";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: Request) {
  const c = new URL(req.url).searchParams.get("c") ?? "";
  if (!UUID.test(c)) return NextResponse.json({ ok: false }, { status: 400 });
  const actor = await viewer();
  const mine = actor?.companyId ?? null;
  // only a company whose name the reader could have seen on the Wire: a suspended, restricted or closed one (or an id that names nothing)
  // answers 404 here as its record and its posts do, so a raw id does not read its followers or whom it worked with
  if (!(await onWireFor(c, actor))) return NextResponse.json({ ok: false }, { status: 404 });
  const [follow, mutual] = await Promise.all([
    followOf(c, mine),
    mine && mine !== c ? mutualsWith(mine, c) : Promise.resolve(null),
  ]);
  return NextResponse.json({
    ok: true,
    followers: follow.followers,
    mutuals: mutual ? { count: mutual.named.length + mutual.unlisted, names: mutual.named.slice(0, 2).map((m) => m.name) } : null,
  }, { headers: { "cache-control": "no-store" } });
}
