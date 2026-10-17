import { z } from "zod";
export const OfferInput = z.object({ toCompanyId: z.string().uuid(), fieldId: z.string().trim().min(2).max(8), year: z.coerce.number().int().min(2000).max(new Date().getFullYear()) });
export const VouchIdInput = z.object({ vouchId: z.string().uuid() });
/** Offers a company may make in a calendar month (SPEC §Vouches · 7, U4). The spec names no number; five is the default until the client says otherwise. */
export const MONTHLY_CEILING = 5;
/** Days a withdrawn vouch rests before the same pair may be offered again: offer → withdraw → offer cannot ping the recipient more than monthly. */
export const REOFFER_DAYS = 30;
