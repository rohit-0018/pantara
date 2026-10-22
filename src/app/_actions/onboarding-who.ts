"use server";
import "@/registry/jobs";
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { createCompany } from "@/modules/companies/acts/create";
import { requestJoin, decideJoinRequest, withdrawJoinRequest } from "@/modules/companies/acts/join-requests";
import type { Currency } from "@/core/money";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string).trim() : "");
const opt = (d: FormData, k: string) => {
  const v = str(d, k);
  return v ? v : undefined;
};

async function fileOf(d: FormData, k: string): Promise<Buffer | undefined> {
  const f = d.get(k);
  if (!f || typeof f === "string" || !("arrayBuffer" in f)) return undefined;
  const buf = Buffer.from(await f.arrayBuffer());
  return buf.length > 0 ? buf : undefined;
}

export async function createCompanyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const kind = str(d, "kind") === "individual" ? "individual" : "company";
  const name = opt(d, "name");
  const handle = opt(d, "handle");
  const registeredIn = opt(d, "registeredIn");
  const size = opt(d, "size") as any;
  const website = opt(d, "website");
  const registrationNumber = opt(d, "registrationNumber");
  const location = opt(d, "location");
  const city = opt(d, "city");
  const trade = opt(d, "trade");
  const country = opt(d, "country");
  const contractLaw = opt(d, "contractLaw");
  const currency = opt(d, "currency") as Currency | undefined;
  const timezone = opt(d, "timezone");

  const isWebsitePublic = d.get("linkWebsitePublic") === "true" || d.get("linkWebsitePublic") === "on";
  const isXPublic = d.get("linkXPublic") === "true" || d.get("linkXPublic") === "on";
  const isOtherPublic = d.get("linkOtherPublic") === "true" || d.get("linkOtherPublic") === "on";

  const rawWebsite = opt(d, "linkWebsite") || (kind === "company" ? website : undefined);
  const rawX = opt(d, "linkX");
  const rawOther = opt(d, "linkOther");

  // SPEC §A company record · links: private by default, kept attached to person when unticked
  const links =
    rawWebsite || rawX || rawOther
      ? {
          website: rawWebsite || undefined,
          websitePublic: isWebsitePublic || kind === "company",
          x: rawX || undefined,
          xPublic: isXPublic,
          other: rawOther || undefined,
          otherPublic: isOtherPublic,
        }
      : undefined;

  const cvFile = await fileOf(d, "cvFile");
  const cvPublic = d.get("cvPublic") === "true" || d.get("cvPublic") === "on" || d.get("cvPublic") === "1";

  const out = await createCompany({
    kind,
    name,
    handle,
    registeredIn,
    size,
    website,
    registrationNumber,
    location,
    city,
    trade,
    country,
    contractLaw,
    currency,
    timezone,
    links,
    cvFile,
    cvPublic,
  });

  if (out.ok) {
    return { ...out, href: "/start?step=work" };
  }
  return out;
}

export async function requestJoinAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const companyId = opt(d, "companyId");
  const companyName = opt(d, "companyName");
  const companyWebsite = opt(d, "companyWebsite");
  return requestJoin({ companyId, companyName, companyWebsite });
}

export async function decideJoinRequestAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const requestId = str(d, "requestId");
  const decision = str(d, "decision") === "accept" ? "accept" : "decline";
  const role = str(d, "role") === "manager" ? "manager" : "viewer";
  return decideJoinRequest({ requestId, decision, role });
}

export async function withdrawJoinRequestAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const requestId = str(d, "requestId");
  return withdrawJoinRequest({ requestId });
}
