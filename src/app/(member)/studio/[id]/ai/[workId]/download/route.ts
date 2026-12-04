// A Pantara AI result as a file to keep (client call 2026-11-24, 01:44:00: "a download button next to open and run again"): a website
// preview as .html, a drawing as .svg, a picture as its image, everything else as its text in .md. Only the company that asked for it reads it; never rendered here.
import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { aiWorkById, pictureFile, siteLogo } from "@/modules/studio/ai-queries";
import { downloadOf, officeOf, fileStem } from "@/modules/studio/ai-download";
import { renderOffice } from "@/core/engine/office";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f-]{36}$/;

export async function GET(req: Request, ctx: { params: Promise<{ id: string; workId: string }> }) {
  const { id, workId } = await ctx.params;
  const who = await viewer();
  const w = who?.companyId && UUID.test(id) && UUID.test(workId) ? await aiWorkById(workId, who.companyId) : null;
  if (!w || w.plan_id !== id || w.state !== "done") return new NextResponse("Not found", { status: 404 });
  const pic = w.picture_id ? await pictureFile(w.id, who!.companyId!) : null;
  const as = new URL(req.url).searchParams.get("as");
  const file = officeOf(w.office);
  const made = file && (!as || as === file.kind) ? await renderOffice(file.kind, file.spec) : null;
  const f = pic ? { ...pic, body: new Uint8Array(pic.body) } : made?.ok ? { name: `${fileStem(w.title)}-v${w.version}.${made.ext}`, type: made.mime, body: new Uint8Array(made.bytes) } : downloadOf({ ...w, logo: w.html ? await siteLogo(w.plan_id, who!.companyId!) : null }, as === "svg" || as === "html" || as === "md" ? as : undefined);
  if (!f) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(f.body, {
    headers: {
      "content-type": f.type, "content-disposition": `attachment; filename="${f.name}"`, "x-content-type-options": "nosniff",
      "content-security-policy": "sandbox; default-src 'none'", "cache-control": "private, no-store", "referrer-policy": "no-referrer",
    },
  });
}
