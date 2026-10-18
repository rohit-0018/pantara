// money.fundHold (payer) / money.confirmReceipt (operator, manual rail) — SCOPE p4 "Held funds"; design/08 §The lifecycle
import { platformText } from "@/modules/admin/queries";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { env } from "@/core/env";
import { notify } from "@/core/notify";
import { rail, type RailHold } from "@/core/ports/rail";
import type { Tx } from "@/core/db/client";
import { fmt } from "@/core/money";
import { HoldIdInput, RecordRefInput } from "../schema";
import { book, ACCOUNT } from "./ledger";

export async function tellCompany(tx: Tx, companyId: string, n: { kind: string; title: string; body?: string | null; href: string; eventId?: string | null }) {
  const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", companyId).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
  for (const p of people) await notify(tx, { personId: p.person_id, companyId, category: "money", ...n });
}

export function railHold(h: { id: string; amount: string | bigint; currency: string; payer_company_id: string; payee_company_id: string | null; rail_ref: string | null }, jobCode: string): RailHold {
  return { id: h.id, amount: BigInt(h.amount), currency: h.currency, jobCode, payerCompanyId: h.payer_company_id, payeeCompanyId: h.payee_company_id, railRef: h.rail_ref };
}

/** pending → held: the rail has the money. Shared by the operator's receipt and the Stripe webhook. */
export async function markHeld(tx: Tx, holdId: string, railRef: string, emit: (e: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>) {
  const h = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select(["jobs.code", "jobs.holder_company_id"]).where("holds.id", "=", holdId).forUpdate("holds").executeTakeFirst();
  if (!h) throw new Refused("No such hold.", "not-found");
  if (h.state === "held") return h;
  if (h.state !== "pending") throw new Refused(`That hold is ${h.state}; it cannot be funded now.`, "not-pending");
  const now = new Date();
  await tx.updateTable("holds").set({ state: "held", held_at: now, rail_ref: railRef, payee_company_id: h.payee_company_id ?? h.holder_company_id }).where("id", "=", h.id).execute();
  await book(tx, `fund:${h.id}`, h.currency, [
    { account: ACCOUNT.custody(h.rail), amount: BigInt(h.amount), kind: "hold" },
    { account: ACCOUNT.external(h.rail), amount: -BigInt(h.amount), kind: "hold" }, // paid in from outside: the payer's own balance is untouched
  ], { jobId: h.job_id, holdId: h.id });
  const ev = await emit({ name: "hold.held", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, amount: h.amount.toString(), currency: h.currency, rail: h.rail, railRef } });
  await tellCompany(tx, h.payer_company_id, { kind: "hold.held", title: `${fmt(h.amount, h.currency)} is held for ${h.code}`, body: "It releases when both sides confirm the work.", href: `/jobs/${h.code}`, eventId: ev.id });
  const payee = h.payee_company_id ?? h.holder_company_id;
  if (payee) await tellCompany(tx, payee, { kind: "hold.held", title: `${h.code} is funded: ${fmt(h.amount, h.currency)} held`, body: "Deliver, and it releases when both sides confirm.", href: `/jobs/${h.code}`, eventId: ev.id });
  return h;
}

export const fundHold = defineAct({
  name: "money.fundHold",
  input: HoldIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const h = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select("jobs.code").where("holds.id", "=", input.holdId).forUpdate("holds").executeTakeFirst();
    if (!h) throw new Refused("No such hold.", "not-found");
    may(actor, "job.poster", { companyId: h.payer_company_id });
    if (h.state !== "pending") throw new Refused(h.state === "held" ? "It is already funded." : `That hold is ${h.state}.`, "not-pending");
    const r = await rail(h.rail).createHold(railHold(h, h.code), { returnUrl: `${env().APP_URL}/money`, payerEmail: actor.email });
    if (r.status === "redirect") {
      await tx.updateTable("holds").set({ rail_ref: r.ref }).where("id", "=", h.id).execute();
      await emit({ name: "hold.checkout_opened", subjectType: "hold", subjectId: h.id, data: { rail: h.rail, ref: r.ref } });
      return did("Taking you to the payment page.", { href: r.href });
    }
    if (r.status === "needs_operator") {
      if (r.ref && r.ref !== h.rail_ref) await tx.updateTable("holds").set({ rail_ref: r.ref }).where("id", "=", h.id).execute();
      await emit({ name: "hold.instructions_given", subjectType: "hold", subjectId: h.id, data: { rail: h.rail, ref: r.ref ?? null } });
      // a bank transfer needs an account to pay into, not only a reference (QA row 37): the operator publishes it on /ops/settings
      const bank = h.rail === "manual" ? await platformText("bank_details", tx) : null;
      const usdc = h.rail === "usdc" ? env().USDC_TREASURY_ADDRESS || await platformText("usdc_address", tx) : null;
      const where = h.rail === "manual" ? (bank ? ` Pay into: ${bank}.` : " The account to pay into has not been published yet; ask support for it, quoting the reference.")
        : h.rail === "usdc" ? (usdc ? ` Send to: ${usdc}.` : " The address to send to has not been published yet; ask support for it, quoting the memo.") : "";
      return did(`${r.says}${where} Once confirmed, the money shows as held.`, { href: "/money", shows: { reference: r.ref ?? null, bank, usdc } });
    }
    await markHeld(tx, h.id, r.ref, emit);
    return did("Funded and held.", { href: "/money" });
  },
});

export const confirmReceipt = defineAct({
  name: "money.confirmReceipt",
  input: RecordRefInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const h = await markHeld(tx, input.holdId, input.reference, emit);
    await audit(tx, actor, "money.confirmReceipt", "hold", h.id, input.reference, { amount: h.amount.toString(), currency: h.currency });
    return did(`${fmt(h.amount, h.currency)} recorded as held for ${h.code}.`, { href: "/ops/money" });
  },
});
