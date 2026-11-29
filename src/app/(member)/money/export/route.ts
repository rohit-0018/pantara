import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDate } from "@/core/when";
import { csvCell as esc, csvMoney as decimal } from "@/core/csv";
import { accountingExport, statementOf } from "@/modules/money/money-queries";

export const dynamic = "force-dynamic";

/** Money for the company's accounts (Plans "Data": House): every settled payment in and out, in the columns Xero and QuickBooks import a
 *  bank statement by (Date, Amount, Payee, Description, Reference), with the currency and Pantara's fee beside them. */
export async function GET() {
  const actor = await viewer();
  if (!actor?.companyId) return new NextResponse("Not found", { status: 404 });
  if (!allowed(actor, "company.money", null).ok) return new NextResponse("Only someone who manages the company's money exports it.", { status: 403, headers: { "content-type": "text/plain; charset=utf-8" } });
  if (!(await accountingExport(actor.companyId))) return new NextResponse("The accounting export is part of House. See the plans at /premium.", { status: 403, headers: { "content-type": "text/plain; charset=utf-8" } });
  const day = (d: Date) => fmtDate(d, { timezone: actor.settings.timezone, dateFormat: "yyyy-MM-dd" });
  const lines = [["Date", "Amount", "Currency", "Payee", "Description", "Reference", "Pantara fee"].map(esc).join(",")];
  for (const l of await statementOf(actor.companyId)) lines.push([day(l.at), decimal(l.amount), l.currency, l.other, l.description, l.reference, l.fee ? decimal(l.fee) : ""].map(esc).join(","));
  return new NextResponse(lines.join("\n") + "\n", { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="pantara-money-${day(new Date())}.csv"` } });
}
