"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { updateSettings, updateProfile, acceptTerms, setConsent, addSocialLink, removeSocialLink } from "@/modules/accounts/acts/settings";
import { changePassword, changeEmail, confirmEmailChange, resendEmailChange, cancelEmailChange, enable2fa, confirm2fa, disable2fa } from "@/modules/accounts/acts/credentials";
import { endSession, endOtherSessions, switchCompany } from "@/modules/accounts/acts/sessions";
import { requestExport, requestDeletion, cancelDeletion } from "@/modules/accounts/acts/data";
import { inviteMember, withdrawInvite, changeRole, removeMember, transferOwnership } from "@/modules/companies/acts/members";
import { updateCompany, setFields, changeHandle } from "@/modules/companies/acts/company";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

export async function settingsAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  return updateSettings({ timezone: opt(d, "timezone"), currency: opt(d, "currency"), dateFormat: opt(d, "dateFormat"), contactRule: opt(d, "contactRule") });
}
export async function profileAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  return updateProfile({ name: str(d, "name"), headline: str(d, "headline"), bio: str(d, "bio") });
}
export async function companyAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  return updateCompany({ name: opt(d, "name"), trade: str(d, "trade"), location: str(d, "location"), size: opt(d, "size"), description: str(d, "description"), inDirectory: d.get("inDirectory") === "on" });
}
export async function fieldsAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  return setFields({ worked: d.getAll("worked").map(String), wanted: d.getAll("wanted").map(String) });
}
export async function handleAction(_: Outcome | null, d: FormData): Promise<Outcome> { return changeHandle({ handle: str(d, "handle") }); }
export async function passwordAction(_: Outcome | null, d: FormData): Promise<Outcome> { return changePassword({ current: str(d, "current"), next: str(d, "next") }); }
export async function emailAction(_: Outcome | null, d: FormData): Promise<Outcome> { return changeEmail({ email: str(d, "email"), password: str(d, "password") }); }
export async function confirmEmailAction(_: Outcome | null, d: FormData): Promise<Outcome> { return confirmEmailChange({ code: str(d, "code") }); }
export async function resendEmailChangeAction(_: Outcome | null, __: FormData): Promise<Outcome> { return resendEmailChange({}); }
export async function cancelEmailChangeAction(_: Outcome | null, __: FormData): Promise<Outcome> { return cancelEmailChange({}); }
export async function enable2faAction(): Promise<Outcome> { return enable2fa({}); }
export async function confirm2faAction(_: Outcome | null, d: FormData): Promise<Outcome> { return confirm2fa({ code: str(d, "code"), password: str(d, "password") }); }
export async function disable2faAction(_: Outcome | null, d: FormData): Promise<Outcome> { return disable2fa({ password: str(d, "password") }); }
export async function endSessionAction(_: Outcome | null, d: FormData): Promise<Outcome> { return endSession({ sessionId: str(d, "sessionId") }); }
export async function endOthersAction(_: Outcome | null, __: FormData): Promise<Outcome> { return endOtherSessions({}); }
export async function switchCompanyAction(_: Outcome | null, d: FormData): Promise<Outcome> { return switchCompany({ companyId: str(d, "companyId") }); }
export async function acceptTermsAction(_: Outcome | null, d: FormData): Promise<Outcome> { return acceptTerms({ termsVersionId: str(d, "termsVersionId") }); }
export async function consentAction(_: Outcome | null, d: FormData): Promise<Outcome> { return setConsent({ key: str(d, "key") as "analytics", allowed: d.get("allowed") === "on" }); }
export async function exportAction(_: Outcome | null, __: FormData): Promise<Outcome> { return requestExport({}); }
export async function deleteAction(_: Outcome | null, d: FormData): Promise<Outcome> { return requestDeletion({ password: str(d, "password"), confirm: str(d, "confirm") }); }
export async function cancelDeleteAction(_: Outcome | null, __: FormData): Promise<Outcome> { return cancelDeletion({}); }
export async function inviteAction(_: Outcome | null, d: FormData): Promise<Outcome> { return inviteMember({ email: str(d, "email"), role: str(d, "role") }); }
export async function withdrawInviteAction(_: Outcome | null, d: FormData): Promise<Outcome> { return withdrawInvite({ inviteId: str(d, "inviteId") }); }
export async function roleAction(_: Outcome | null, d: FormData): Promise<Outcome> { return changeRole({ personId: str(d, "personId"), role: str(d, "role") }); }
export async function removeMemberAction(_: Outcome | null, d: FormData): Promise<Outcome> { return removeMember({ personId: str(d, "personId") }); }
export async function transferAction(_: Outcome | null, d: FormData): Promise<Outcome> { return transferOwnership({ personId: str(d, "personId") }); }
export async function socialAddAction(_: Outcome | null, d: FormData): Promise<Outcome> { return addSocialLink({ kind: str(d, "kind"), url: str(d, "url"), onCompany: d.get("onCompany") === "on" }); }
export async function socialRemoveAction(_: Outcome | null, d: FormData): Promise<Outcome> { return removeSocialLink({ id: str(d, "id") }); }
