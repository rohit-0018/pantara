// Pantara AI's draft for a job, as a file (Checklist 52.2, 53): the owner, and the worker while they hold the job, download the first version
// to finish, correct and sign off. Never rendered here: a website comes as .html, a drawing as .svg, a picture as its image, the rest as .md.
import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { draftForViewer } from "@/modules/jobs/ready-queries";
import { aiWorkById, pictureFile, siteLogo } from "@/modules/studio/ai-queries";
import { downloadOf } from "@/modules/studio/ai-download";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!/^J-[A-Z0-9]{2,8}$/i.test(code)) return new NextResponse("Not found", { status: 404 });
  const d = await draftForViewer(code, await viewer());
  const w = d ? await aiWorkById(d.workId, d.companyId) : null;
  if (!d || !w || w.state !== "done") return new NextResponse("Not found", { status: 404 });
  const pic = w.picture_id ? await pictureFile(w.id, d.companyId) : null;
  const f = pic ? { ...pic, body: new Uint8Array(pic.body) } : downloadOf({ ...w, logo: w.html ? await siteLogo(w.plan_id, d.companyId) : null });
  if (!f) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(f.body, {
    headers: {
      "content-type": f.type, "content-disposition": `attachment; filename="${f.name}"`, "x-content-type-options": "nosniff",
      "content-security-policy": "sandbox; default-src 'none'", "cache-control": "private, no-store", "referrer-policy": "no-referrer",
    },
  });
}
