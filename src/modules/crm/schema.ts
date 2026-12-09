// Contacts, the umbrella CRM (design/42): the inputs every act reads.
import { z } from "zod";

/** The channels a contact can be reached on, in the order the client named them (chat 2026-12-03), then the rest. */
export const CHANNELS = ["x", "telegram", "granola", "whatsapp", "instagram", "linkedin", "substack", "email", "phone", "web"] as const;
export type Channel = (typeof CHANNELS)[number];
/** Where an event on the timeline came from: a channel, Pantara's own inbox, or a meeting. */
export const EVENT_CHANNELS = ["pantara", ...CHANNELS, "meeting"] as const;
export type EventChannel = (typeof EVENT_CHANNELS)[number];
export const MARKS = ["priority", "close", "favourite"] as const;
export type Mark = (typeof MARKS)[number];
export const EVENT_KINDS = ["note", "message", "update", "life", "article", "reply"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
/** The channels a member can ask to be connected (Plaid is a bank feed, not a contact channel, and is asked for here too). */
export const ASKABLE = ["email", "x", "telegram", "whatsapp", "linkedin", "instagram", "substack", "granola", "plaid"] as const;

const id = z.string().uuid();
const text = (max: number) => z.string().trim().max(max);
const optText = (max: number) => z.string().trim().max(max).optional().transform((v) => (v ? v : undefined));

export const HandleInput = z.object({ channel: z.enum(CHANNELS), value: text(200).min(1) });

export const AddContactInput = z.object({
  name: text(120).min(1, "Give them a name."),
  headline: optText(200),
  org: optText(120),
  private: z.boolean().default(false),
  handles: z.array(HandleInput).max(12).default([]),
  marks: z.array(z.enum(MARKS)).max(3).default([]),
  linkedCompanyId: id.optional(),
  /** the Pantara member this contact is, when added from their profile */
  linkedPersonId: id.optional(),
});
export type AddContact = z.infer<typeof AddContactInput>;

export const EditContactInput = z.object({ contactId: id, name: text(120).min(1, "Give them a name."), headline: optText(200), org: optText(120), topics: z.array(text(40).min(2)).max(12).default([]) });
export const ContactRef = z.object({ contactId: id });
export const AddHandleInput = HandleInput.extend({ contactId: id });
export const RemoveHandleInput = HandleInput.extend({ contactId: id });
export const MarkInput = z.object({ contactId: id, mark: z.enum(MARKS), on: z.boolean() });
export const PrivacyInput = z.object({ contactId: id, private: z.boolean() });
export const MergeInput = z.object({ keepId: id, dropId: id });
export const LinkInput = z.object({ contactId: id, companyId: id.nullable() });

export const LogInput = z.object({
  contactId: id,
  kind: z.enum(["note", "update", "life", "article", "message"]),
  channel: z.enum(EVENT_CHANNELS).default("meeting"),
  direction: z.enum(["in", "out", "none"]).default("none"),
  title: optText(200),
  body: text(8000).min(1, "Write what happened."),
  url: z.string().trim().url().max(500).optional().or(z.literal("").transform(() => undefined)),
});
export const ReplyInput = z.object({ contactId: id, channel: z.enum(EVENT_CHANNELS), body: text(4000).min(1, "Write the reply first.") });
export const ImportInput = z.object({ text: z.string().max(400_000).min(1, "Paste or pick a file first."), private: z.boolean().default(false) });
export const WatchInput = z.object({ contactId: id.optional(), companyId: id.optional() }).refine((v) => !!v.contactId || !!v.companyId, "Pick a contact or a company to watch.");
export const WatchRef = z.object({ watchId: id });
export const TopicInput = z.object({ topic: text(40).min(2, "A topic is two letters or more.") });
export const AskChannelInput = z.object({ channel: z.enum(ASKABLE) });
export const DraftInput = z.object({ contactId: id, channel: z.enum(EVENT_CHANNELS).default("pantara"), aim: optText(300) });

/** A channel's name as a member reads it. */
export const CHANNEL_NAME: Record<EventChannel | "plaid", string> = {
  pantara: "Pantara", x: "X", telegram: "Telegram", granola: "Granola", whatsapp: "WhatsApp", instagram: "Instagram", linkedin: "LinkedIn",
  substack: "Substack", email: "Email", phone: "Phone", web: "Website", meeting: "Meeting", plaid: "Plaid",
};
export const MARK_NAME: Record<Mark, string> = { priority: "Priority", close: "Close friend", favourite: "Favourite" };
export const KIND_NAME: Record<EventKind, string> = { note: "Note", message: "Message", update: "Update", life: "Life update", article: "Article", reply: "Reply" };
