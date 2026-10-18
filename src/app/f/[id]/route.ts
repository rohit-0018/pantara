// Serve a stored file to somebody allowed to see it; the storage key is never exposed (design/07 §Files).
import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { fileForViewer, fileCachePolicy, fileCaching } from "@/core/files";
import { storage } from "@/core/ports/storage";

export const dynamic = "force-dynamic";

const EXT: Record<string, string> = { "application/json": ".json", "application/pdf": ".pdf", "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "text/csv": ".csv" };

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const file = await fileForViewer(id, await viewer());
  if (!file) return new NextResponse("Not found", { status: 404 });
  if (file.scan_result === "infected") return new NextResponse("Not available", { status: 410 });
  // a logo or photo is kept by the browser that may see it; every other file is not (25 F-18). The check above runs on every request,
  // so a revalidation of a file the viewer may no longer see is refused, never answered "not modified"
  const caching = fileCaching(await fileCachePolicy(file), file.id, req.headers.get("if-none-match"));
  if (caching.notModified) return new NextResponse(null, { status: 304, headers: caching.headers });
  const body = await storage().get(file.storage_key);
  const inline = file.mime.startsWith("image/");
  const ext = EXT[file.mime] ?? ""; // a download opens in the right program (design/22 A16: the export arrived as "export-753b0a53")
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "content-type": file.mime,
      "content-length": String(body.length),
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${file.kind}-${file.id.slice(-8)}${ext}"`,
      "x-content-type-options": "nosniff",
      ...caching.headers,
    },
  });
}
