// Serve a stored file to somebody allowed to see it; the storage key is never exposed (design/07 §Files).
import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { fileForViewer } from "@/core/files";
import { storage } from "@/core/ports/storage";

export const dynamic = "force-dynamic";

const EXT: Record<string, string> = { "application/json": ".json", "application/pdf": ".pdf", "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "text/csv": ".csv" };

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const file = await fileForViewer(id, await viewer());
  if (!file) return new NextResponse("Not found", { status: 404 });
  if (file.scan_result === "infected") return new NextResponse("Not available", { status: 410 });
  const body = await storage().get(file.storage_key);
  const inline = file.mime.startsWith("image/");
  const ext = EXT[file.mime] ?? ""; // a download opens in the right program (design/22 A16: the export arrived as "export-753b0a53")
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "content-type": file.mime,
      "content-length": String(body.length),
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${file.kind}-${file.id.slice(-8)}${ext}"`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}
