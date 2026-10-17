// GET /c/[token]/file — the credential as a PDF, for anyone holding the link; the file names the same link to check it (SPEC §A company record · 8, U4).
import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { env } from "@/core/env";
import { credentialByToken } from "@/modules/records/queries";
import { CredentialPdf } from "@/modules/records/ui/CredentialPdf";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(token)) return new NextResponse("Not found", { status: 404 });
  const c = await credentialByToken(token);
  if (!c) return new NextResponse("Not found", { status: 404 });
  const buf = await renderToBuffer(<CredentialPdf c={c} checkUrl={`${env().APP_URL}/c/${token}`} />);
  const name = c.handle.replace(/[^a-z0-9-]/gi, "") || "credential";
  return new NextResponse(new Uint8Array(buf), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="pantara-credential-${name}.pdf"`, "cache-control": "no-store" } });
}
