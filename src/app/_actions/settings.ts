"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { updateSettings, updateProfile, setPicture, acceptTerms, setConsent, addSocialLink, removeSocialLink } from "@/modules/accounts/acts/settings";
import { changePassword, changeEmail, confirmEmailChange, resendEmailChange, cancelEmailChange, enable2fa, confirm2fa, disable2fa, regenerateRecoveryCodes } from "@/modules/accounts/acts/credentials";
import { endSession, endOtherSessions, switchCompany, dismissMoved, setSessionPlace, clearSessionPlace } from "@/modules/accounts/acts/sessions";
import { requestExport, requestDeletion, cancelDeletion } from "@/modules/accounts/acts/data";
import { inviteMember, withdrawInvite, changeRole, removeMember, transferOwnership, leaveCompany } from "@/modules/companies/acts/members";
import { updateCompany, setFields, changeHandle } from "@/modules/companies/acts/company";
import { setModelKey, removeModelKey } from "@/modules/companies/acts/model-key";
import { setIndustries, fillIndustryFromCodes } from "@/modules/companies/acts/industry";
import { disconnectLogin } from "@/modules/accounts/acts/login-links";
import { saveSocialCard, postSocialCard } from "@/modules/accounts/acts/cards";
import { SOCIAL_KEYS, listFrom } from "@/modules/accounts/cards";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

export async function settingsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return updateSettings({ timezone: opt(d, "timezone"), currency: opt(d, "currency"), dateFormat: opt(d, "dateFormat"), contactRule: opt(d, "contactRule"), browseMode: opt(d, "browseMode"), country: opt(d, "country"), contractLaw: opt(d, "contractLaw") as "delaware" | undefined });
}
export async function profileAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return updateProfile({ name: str(d, "name"), headline: str(d, "headline"), bio: str(d, "bio") });
}
export async function companyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return updateCompany({ name: opt(d, "name"), trade: str(d, "trade"), location: str(d, "location"), size: opt(d, "size"), description: str(d, "description"), ...(d.has("website") ? { registeredIn: str(d, "registeredIn"), website: str(d, "website"), registrationNumber: str(d, "registrationNumber"), registrationPending: d.get("registrationPending") === "on" } : {}), inDirectory: d.get("inDirectory") === "on", hideConnections: d.get("hideConnections") === "on" });
}
export async function fieldsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return setFields({ worked: d.getAll("worked").map(String), wanted: d.getAll("wanted").map(String) });
}
/** The company's industry (client checklist, item 73): one main sub-bracket, up to two more, and Something else in its own words. */
export async function industryAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const main = opt(d, "industry_main");
  return setIndustries({ main, more: d.getAll("industry_more").map(String).filter((x) => x && x !== main), other: opt(d, "industry_other") });
}
/** The registered activity codes fill the industry in (item 74.2): read from Companies House, or typed in one of the three lists. */
export async function industryCodesAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  if (str(d, "from") === "register") return fillIndustryFromCodes({});
  const scheme = (opt(d, "scheme") ?? "sic") as "sic" | "nace" | "naics";
  const codes = (str(d, "codes") ?? "").split(/[\s,;]+/).filter(Boolean).slice(0, 8).map((code) => ({ scheme, code }));
  if (!codes.length) return { ok: false, refused: true, says: "Type at least one activity code.", code: "no-codes", field: "codes" };
  return fillIndustryFromCodes({ codes });
}
export async function handleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return changeHandle({ handle: str(d, "handle") }); }
export async function passwordAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return changePassword({ current: str(d, "current"), next: str(d, "next") }); }
export async function emailAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return changeEmail({ email: str(d, "email"), password: str(d, "password") }); }
export async function confirmEmailAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return confirmEmailChange({ code: str(d, "code") }); }
export async function resendEmailChangeAction(_: Outcome | null, __: FormData): Promise<Outcome> { opFrom(__); return resendEmailChange({}); }
export async function cancelEmailChangeAction(_: Outcome | null, __: FormData): Promise<Outcome> { opFrom(__); return cancelEmailChange({}); }
export async function enable2faAction(): Promise<Outcome> { return enable2fa({}); }
export async function confirm2faAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return confirm2fa({ code: str(d, "code"), password: str(d, "password") }); }
export async function recoveryCodesAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return regenerateRecoveryCodes({ password: str(d, "password") }); }
export async function disable2faAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return disable2fa({ password: str(d, "password") }); }
export async function endSessionAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return endSession({ sessionId: str(d, "sessionId") }); }
export async function sessionPlaceAction(input: { lat: number; lon: number; accuracy?: number }): Promise<Outcome> { return setSessionPlace(input); }
export async function clearPlaceAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return clearSessionPlace({ sessionId: str(d, "sessionId") }); }
export async function endOthersAction(_: Outcome | null, __: FormData): Promise<Outcome> { opFrom(__); return endOtherSessions({}); }
export async function dismissMovedAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return dismissMoved({}); }
export async function switchCompanyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return switchCompany({ companyId: str(d, "companyId") }); }
export async function acceptTermsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return acceptTerms({ termsVersionId: str(d, "termsVersionId") }); }
export async function consentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setConsent({ key: str(d, "key") as "analytics" | "product_mail", allowed: d.get("allowed") === "on" }); }
export async function exportAction(_: Outcome | null, __: FormData): Promise<Outcome> { opFrom(__); return requestExport({}); }
export async function deleteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return requestDeletion({ password: str(d, "password"), confirm: str(d, "confirm") }); }
export async function cancelDeleteAction(_: Outcome | null, __: FormData): Promise<Outcome> { opFrom(__); return cancelDeletion({}); }
export async function inviteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return inviteMember({ email: str(d, "email"), role: str(d, "role") }); }
export async function withdrawInviteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return withdrawInvite({ inviteId: str(d, "inviteId") }); }
export async function roleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return changeRole({ personId: str(d, "personId"), role: str(d, "role") }); }
export async function leaveCompanyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return leaveCompany({}); }
export async function removeMemberAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeMember({ personId: str(d, "personId") }); }
export async function transferAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return transferOwnership({ personId: str(d, "personId") }); }
export async function socialAddAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return addSocialLink({ kind: str(d, "kind"), url: str(d, "url"), onCompany: d.get("onCompany") === "on" }); }
export async function socialRemoveAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeSocialLink({ id: str(d, "id") }); }

export async function disconnectLoginAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return disconnectLogin({ provider: str(d, "provider") }); }
/** The social card form: lists typed one per line (or with commas), and one "who sees it" choice per item, sent as shown.<item>. */
export async function socialCardAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const shown = Object.fromEntries(SOCIAL_KEYS.map((k) => [k, str(d, `shown.${k}`)]).filter(([, v]) => v));
  return saveSocialCard({ line: str(d, "line"), place: str(d, "place"), hobbies: listFrom(str(d, "hobbies")), causes: listFrom(str(d, "causes")), charities: listFrom(str(d, "charities")), goals: listFrom(str(d, "goals")), shown });
}
export async function postSocialCardAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return postSocialCard({ post: str(d, "post") === "yes" }); }
export async function modelKeySetAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setModelKey({ provider: str(d, "provider"), key: str(d, "key"), model: opt(d, "model") }); }
export async function modelKeyRemoveAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeModelKey({}); }
/** The profile picture picked in Settings (0112): one of the drawn designs, or none for the initials. */
export async function setPictureAction(picture: string | null): Promise<Outcome> { return setPicture({ picture }); }

