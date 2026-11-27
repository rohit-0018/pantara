// Serve a stored file to somebody allowed to see it; the storage key is never exposed (design/07 §Files).
import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { env } from "@/core/env";
import { fileForViewer, fileCachePolicy, fileCaching, readStored } from "@/core/files";

export const dynamic = "force-dynamic";

const EXT: Record<string, string> = { "application/json": ".json", "application/pdf": ".pdf", "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "text/csv": ".csv", "text/plain": ".txt", "text/markdown": ".md",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx", "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx", "application/zip": ".zip" };

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const who = await viewer();
  const file = await fileForViewer(id, who);
  // signed out, a file's link (the export mail's among them) goes to sign in and back, as the invoice PDF does
  if (!file && !who) return NextResponse.redirect(new URL(`/enter?to=${encodeURIComponent(`/f/${id}`)}`, env().APP_URL));
  if (!file) return new NextResponse("Not found", { status: 404 });
  if (file.scan_result === "infected") return new NextResponse("Not available", { status: 410 });
  // a logo or photo is kept by the browser that may see it; every other file is not (25 F-18). The check above runs on every request,
  // so a revalidation of a file the viewer may no longer see is refused, never answered "not modified"
  const caching = fileCaching(await fileCachePolicy(file), file.id, req.headers.get("if-none-match"));
  if (caching.notModified) return new NextResponse(null, { status: 304, headers: caching.headers });
  const body = await readStored(file);
  const inline = file.mime.startsWith("image/");
  const ext = EXT[file.mime] ?? ""; // a download opens in the right program (design/22 A16: the export arrived as "export-753b0a53")
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "content-type": file.mime,
      "content-length": String(body.length),
      // a name the Studio's program gave its file (0097) is kept, checked on the way in; every other file is its kind and id
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${file.name ? file.name.replace(/[^\x20-\x7e]/g, "_") : `${file.kind}-${file.id.slice(-8)}${ext}`}"${file.name ? `; filename*=UTF-8''${encodeURIComponent(file.name)}` : ""}`,
      "x-content-type-options": "nosniff",
      ...caching.headers,
    },
  });
}
