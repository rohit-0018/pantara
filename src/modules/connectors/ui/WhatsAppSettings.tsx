// Settings → Connectors: turning the member's WhatsApp off (client 2026-12-12). Connecting, the on/off switch and "ask first" are the
// app's row above.
import { ActForm } from "@/ui/ActForm";
import { LoginNote } from "@/modules/accounts/ui/LoginNote";
import { disconnectWhatsAppAction } from "@/app/_actions/connectors";
import type { WhatsAppConnection } from "../whatsapp-queries";
import { whatsappSays } from "../words";

export function WhatsAppSettings({ c, word }: { c: WhatsAppConnection | null; word?: string }) {
  const note = whatsappSays(word);
  if (!c && !note) return null;
  return (
    <li className="grid gap-2">
      {c && (
        <span className="rounded-[14px] bg-sunk px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="grid gap-0.5 min-w-0 flex-[1_1_240px]">
            <b className="text-[14px] font-semibold">WhatsApp in the Studio</b>
            <span className="text-[12.5px] text-ink-2">{c.phone}{c.name ? ` (${c.name})` : ""}: {c.chats} chat{c.chats === 1 ? "" : "s"} so far, kept 30 days. A reply goes out only when you press Send, and only within 24 hours of the person&rsquo;s last message.</span>
          </span>
          <ActForm action={disconnectWhatsAppAction} submit="Turn off" tone="line" confirm="Press again: Pantara stops reading this number and deletes every message it kept.">{null}</ActForm>
        </span>
      )}
      <LoginNote note={note} />
    </li>
  );
}
