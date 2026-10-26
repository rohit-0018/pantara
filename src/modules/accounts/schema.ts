// Input schemas and length ceilings for the accounts module (SPEC §Security · U5).
import { z } from "zod";
import { CURRENCIES } from "@/core/money";
import { DATE_FORMATS } from "@/core/when";

export const email = z.string().trim().toLowerCase().email().max(254);
export const password = z.string().min(12, "Use at least 12 characters.").max(200);
export const code = z.string().trim().regex(/^\d{6}$/, "The code is six digits.");
export const handle = z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/, "A handle is 3–30 letters, digits or hyphens.");
export const shortText = (max: number) => z.string().trim().max(max);

export const JoinInput = z.object({
  email,
  /** Left out only when joining through a provider (`via`); the act asks for it otherwise. */
  password: password.optional(),
  /** The provider's identity, sealed by core/login-flow: the account is that provider's, and the address is the one it vouched for. */
  via: z.string().max(8000).optional(),
  // the @tag, saved as persons.handle; left out when joining from a colleague's invitation
  handle: handle.optional(),
  /** The person's own name: a licence they confirm, or work they sign, names them (walkthrough B3). */
  personName: shortText(120).optional(),
  to: z.string().max(500).optional(),
  termsVersionId: z.string().uuid().optional(),
  /** The box on Join, ticked: the person read and accepts the terms and the data policy (client call 2026-10-19, item 25). The act refuses
   *  without it, so no way into an account skips it; the version they were shown (termsVersionId) is the one recorded. */
  acceptTerms: z.literal(true, { errorMap: () => ({ message: "Tick the box to accept the terms and the data policy." }) }),
  inviteCode: z.string().trim().max(64).optional(),
  memberInviteToken: z.string().trim().max(200).optional(),
  consent: z.object({ analytics: z.boolean().default(false) }).default({}),
});
export type JoinInput = z.infer<typeof JoinInput>;

export const SignInInput = z.object({ email, password: z.string().min(1).max(200), to: z.string().max(500).optional() });
export const SignInSecondInput = z.object({ ticket: z.string().min(10).max(200), code: z.string().trim().min(6).max(24) });
export const VerifyInput = z.object({ code, to: z.string().max(500).optional() });
export const CorrectEmailInput = z.object({ email });
export const RequestResetInput = z.object({ email });
export const ResetInput = z.object({ email, code, password });
export const ChangePasswordInput = z.object({ current: z.string().min(1).max(200), next: password });
export const ChangeEmailInput = z.object({ email, password: z.string().min(1).max(200) });
export const ConfirmEmailChangeInput = z.object({ code });
export const EndSessionInput = z.object({ sessionId: z.string().uuid() });
/** A device's own location, from the browser once the person granted it (0052): kept to two decimals, about a kilometre. */
export const SessionPlaceInput = z.object({ lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180), accuracy: z.coerce.number().min(0).max(10_000_000).optional() });
export const ClearSessionPlaceInput = z.object({ sessionId: z.string().uuid() });
export const SettingsInput = z.object({
  timezone: z.string().max(64).optional(),
  currency: z.enum(CURRENCIES).optional(),
  dateFormat: z.enum(DATE_FORMATS).optional(),
  contactRule: z.enum(["anyone", "worked_with", "nobody"]).optional(),
  browseMode: z.enum(["visible", "partly", "private"]).optional(),
  country: shortText(80).optional(),
  contractLaw: z.enum(["england-wales", "delaware", "new-york", "singapore", "switzerland"]).optional(),
});
/** The laws a contract can name (default list until the client sends his; design/OPEN-ASKS). */
export const CONTRACT_LAWS = { "england-wales": "England and Wales", delaware: "Delaware", "new-york": "New York", singapore: "Singapore", switzerland: "Switzerland" } as const;
export type ContractLaw = keyof typeof CONTRACT_LAWS;
export const ProfileInput = z.object({
  name: shortText(120).optional(),
  headline: shortText(160).optional(),
  bio: shortText(2000).optional(),
});
export const SocialLinkInput = z.object({ kind: z.enum(["website", "linkedin", "x", "github", "other"]), url: z.string().trim().url().max(500), onCompany: z.boolean().default(true) });
export const RemoveSocialLinkInput = z.object({ id: z.string().uuid() });
export const AcceptTermsInput = z.object({ termsVersionId: z.string().uuid() });
export const ConsentInput = z.object({ key: z.enum(["analytics", "product_mail"]), allowed: z.boolean() });
export const SwitchCompanyInput = z.object({ companyId: z.string().uuid() });
export const TotpConfirmInput = z.object({ code: z.string().trim().regex(/^\d{6}$/) });
/** Turning the second factor on asks for the password too, as turning it off does: a stolen session alone cannot lock the owner out (24 A-6). */
export const TotpEnableInput = TotpConfirmInput.extend({ password: z.string().min(1, "Enter your current password.").max(200) });
export const RecoveryInput = z.object({ ticket: z.string().min(10).max(200), recoveryCode: z.string().trim().min(8).max(32) });
