import { z } from "zod";
/** How many years back a vouch's year may reach; no founding year is stored, so it is 30 for every company (Q25). */
export const VOUCH_YEARS = 30;
export const OfferInput = z.object({ toCompanyId: z.string().uuid(), fieldId: z.string().trim().min(2).max(8), year: z.coerce.number().int().min(new Date().getFullYear() - VOUCH_YEARS).max(new Date().getFullYear()) });
export const VouchIdInput = z.object({ vouchId: z.string().uuid() });
/** Offers a company may make in a calendar month (SPEC §Vouches · 7, U4). The spec names no number; five is kept, a senior call (Q25). */
export const MONTHLY_CEILING = 5;
/** Days a withdrawn vouch rests before the same pair may be offered again: offer → withdraw → offer cannot ping the recipient more than monthly. */
export const REOFFER_DAYS = 30;
