// GET /money/invoices/[number]/pdf — the invoice as a file, for the two parties and operators (SPEC §Money; design/08 §Invoices).
import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { viewer } from "@/core/session";
import { env } from "@/core/env";
import { invoiceByNumber } from "@/modules/money/queries";
import { InvoicePdf } from "@/modules/money/ui/InvoicePdf";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ number: string }> }) {
  const { number } = await ctx.params;
  const actor = await viewer();
  if (!actor) return NextResponse.redirect(new URL(`/enter?to=/money/invoices/${number}`, env().APP_URL));
  const inv = await invoiceByNumber(number, actor.companyId, actor.operator);
  if (!inv) return new NextResponse("Not found", { status: 404 });
  const buf = await renderToBuffer(<InvoicePdf inv={inv} tz={actor.settings} />);
  return new NextResponse(new Uint8Array(buf), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${inv.number}.pdf"` } });
}
