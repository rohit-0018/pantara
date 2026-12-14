"use client";
// Settings → Connections: the member's own Telegram for the Studio (client 2026-12-12). Two steps, said in order: link the account with
// Pantara's bot, then add the bot under Telegram Business → Chatbots and choose the chats it may read.
import { ActForm } from "@/ui/ActForm";
import { linkTelegramAction, disconnectTelegramAction } from "@/app/_actions/connectors";
import type { TelegramConnection } from "../telegram-queries";

const pill = (on: boolean, warn = false) => `shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${warn ? "bg-delivered-room text-disputed-deep" : on ? "bg-brand-soft text-brand-ink" : "bg-sunk text-ink-2"}`;

/** What the row says now, and the step it waits on. */
export function telegramState(c: TelegramConnection | null): { word: string; on: boolean; warn: boolean; says: string } {
  if (!c?.name) return { word: c ? "Waiting for Telegram" : "Off", on: false, warn: false,
    says: c ? "Press Start in the chat with Pantara's bot that opened in Telegram. No Telegram? Press Link Telegram again." : "Pantara AI reads the Telegram chats you choose when you ask, and drafts replies you send yourself. Yours alone, not your company's. Connecting Pantara replaces any other business bot you use." };
  if (c.business === "none") return { word: "One step left", on: false, warn: true, says: `Linked to ${c.name}. In Telegram open Settings → Telegram Business → Chatbots, add Pantara's bot and choose the chats it may read. Connecting Pantara replaces any other business bot you use.` };
  if (c.business === "paused") return { word: "Paused", on: false, warn: true, says: `Pantara's bot is turned off for ${c.name} under Telegram Business → Chatbots. Turn it on there to go on.` };
  return { word: "On", on: true, warn: false,
    says: `${c.name}: ${c.chats} chat${c.chats === 1 ? "" : "s"} so far, kept 30 days.${c.canReply ? " Replies go out only when you press Send." : " To send replies from the Studio, allow the bot to reply under Telegram Business → Chatbots."}` };
}

export function TelegramSettings({ c }: { c: TelegramConnection | null }) {
  const s = telegramState(c);
  return (
    <li className="rounded-[14px] bg-sunk px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="grid gap-0.5 min-w-0 flex-[1_1_240px]">
        <span className="flex items-center gap-2"><b className="text-[14px] font-semibold">Telegram in the Studio</b><span className={pill(s.on, s.warn)}>{s.word}</span></span>
        <span className="text-[12.5px] text-ink-2">{s.says}</span>
      </span>
      {!c?.name && (
        <ActForm action={linkTelegramAction} submit={c ? "Link Telegram again" : "Link Telegram"} tone="dark" follow={false}
          onDone={(o) => { if (o.ok && o.href) window.open(o.href, "_blank", "noopener"); }}>{null}</ActForm>
      )}
      {c && <ActForm action={disconnectTelegramAction} submit="Turn off" tone="line" confirm="Press again: Pantara stops reading your Telegram and deletes every message it kept.">{null}</ActForm>}
    </li>
  );
}
