// Serve a stored file to somebody allowed to see it; the storage key is never exposed (design/07 §Files).
import { NextResponse } from "next/server";
import { db } from "@/core/db/client";
import { viewer } from "@/core/session";
import { storage } from "@/core/ports/storage";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const file = await db().selectFrom("files").selectAll().where("id", "=", id).executeTakeFirst();
  if (!file) return new NextResponse("Not found", { status: 404 });
  const actor = await viewer();
  const mine = actor && (file.owner_person_id === actor.personId || (file.owner_company_id !== null && file.owner_company_id === actor.companyId));
  const isPublicLogo = file.kind === "logo" || file.kind === "photo";
  if (!mine && !isPublicLogo) return new NextResponse("Not found", { status: 404 });
  if (file.scan_result === "infected") return new NextResponse("Not available", { status: 410 });
  const body = await storage().get(file.storage_key);
  const inline = file.mime.startsWith("image/");
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "content-type": file.mime,
      "content-length": String(body.length),
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${file.kind}-${file.id.slice(-8)}"`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}
