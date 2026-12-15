import { CONNECT_COUNTRIES } from "@/core/connect-countries";
import { z } from "zod";
import { CURRENCIES } from "@/core/money";

const minor = z.union([z.bigint(), z.number().int().nonnegative(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v));

export const HoldIdInput = z.object({ holdId: z.string().uuid() });
export const RecordRefInput = z.object({ holdId: z.string().uuid(), reference: z.string().trim().min(2).max(120) });
// by the frozen hold, or by the disputed job: a job with nothing held is decided too (27 S-1)
export const DecideDisputeInput = z.object({
  holdId: z.string().uuid().optional(),
  jobId: z.string().uuid().optional(),
  decision: z.enum(["release", "refund", "split"]),
  payeeMinor: minor.optional(),
  reason: z.string().trim().min(3, "Write the reason; both parties see it.").max(2000),
}).refine((v) => !!v.holdId || !!v.jobId, { message: "Say which dispute.", path: ["jobId"] });
export const AddDestinationInput = z.object({
  rail: z.literal("manual").default("manual"), // a Stripe account is opened by money.connectStripe, never typed in
  label: z.string().trim().min(1).max(80),
  currency: z.enum(CURRENCIES),
  details: z.string().trim().min(4, "The account details.").max(200),
}).refine((v) => v.currency !== "USDC" || /^0x[0-9a-fA-F]{40}$/.test(v.details), { message: "A USDC wallet address on Arbitrum: 0x followed by 40 letters and digits.", path: ["details"] }); // the escrow pays this address directly (ADR-016)
export const EscrowTermsInput = z.object({ holdId: z.string().uuid(), payer: z.string().trim().regex(/^0x[0-9a-fA-F]{40}$/, "Connect a wallet first.") });
export const EscrowFundedInput = z.object({ holdId: z.string().uuid(), txHash: z.string().trim().regex(/^0x[0-9a-fA-F]{64}$/, "A transaction hash.") });
export const ConnectStripeInput = z.object({ country: z.string().refine((c) => c in CONNECT_COUNTRIES, "Choose a country from the list.") });
export const NothingInput = z.object({});
export const DestinationIdInput = z.object({ destinationId: z.string().uuid() });
export const RequestPayoutInput = z.object({ destinationId: z.string().uuid(), amount: minor });
export const RecordPayoutInput = z.object({ payoutId: z.string().uuid(), reference: z.string().trim().min(2).max(120), state: z.enum(["sent", "settled", "failed"]) });
/** Checklist 25: the selling account and its payment links (a member taking money from its own customers, never through Pantara). */
export const OpenSellingInput = ConnectStripeInput;
export const SELL_CURRENCIES = ["GBP", "EUR", "USD"] as const;
export const PaymentLinkInput = z.object({ title: z.string().trim().min(2, "Say what it is for").max(120), amount: z.union([z.bigint(), z.string().regex(/^\d{1,10}$/)]).transform((v) => BigInt(v)).refine((v) => v >= 50n, "At least 0.50").refine((v) => v <= 99_999_999n, "Up to 999,999.99"), currency: z.enum(SELL_CURRENCIES) });
export const EndPaymentLinkInput = z.object({ linkId: z.string().uuid() });
