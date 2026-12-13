// A member's WhatsApp number whose token Meta refused (client 2026-12-12): marked in the kernel, in its own transaction, as Google's is.
import { tx } from "./db/client";

/** Meta refused the token in hand; a connection renewed since `since` is left alone. */
export async function markWhatsAppReconnect(personId: string, since: Date) {
  await tx((t) => t.updateTable("whatsapp_connections").set({ state: "reconnect", updated_at: new Date() }).where("person_id", "=", personId).where("updated_at", "<=", since).execute());
}
