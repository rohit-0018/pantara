"use server";
import "@/registry/jobs";
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { createCompany } from "@/modules/companies/acts/create";
import { requestJoin, decideJoinRequest, withdrawJoinRequest } from "@/modules/companies/acts/join-requests";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string).trim() : "");

export async function createCompanyAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  const kind = str(d, "kind") === "individual" ? "individual" : "company";
  const name = str(d, "name");
  const handle = str(d, "handle");
  const registeredIn = str(d, "registeredIn") || undefined;
  const website = str(d, "website") || undefined;
  const registrationNumber = str(d, "registrationNumber") || undefined;
  const location = str(d, "location") || undefined;
  const trade = str(d, "trade") || undefined;
  const country = str(d, "country") || undefined;
  const contractLaw = str(d, "contractLaw") || undefined;

  const out = await createCompany({
    kind,
    name,
    handle,
    registeredIn,
    website,
    registrationNumber,
    location,
    trade,
    country,
    contractLaw,
  });

  if (out.ok) {
    return { ...out, href: "/start?step=work" };
  }
  return out;
}

export async function requestJoinAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  const companyId = str(d, "companyId");
  return requestJoin({ companyId });
}

export async function decideJoinRequestAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  const requestId = str(d, "requestId");
  const decision = str(d, "decision") === "accept" ? "accept" : "decline";
  const role = str(d, "role") === "manager" ? "manager" : "viewer";
  return decideJoinRequest({ requestId, decision, role });
}

export async function withdrawJoinRequestAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  const requestId = str(d, "requestId");
  return withdrawJoinRequest({ requestId });
}
