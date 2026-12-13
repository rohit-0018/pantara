// Settings → Connectors: turning the member's X off (client 2026-12-13). Connecting, the on/off switch and "ask first" are the app's row above.
import { ActForm } from "@/ui/ActForm";
import { LoginNote } from "@/modules/accounts/ui/LoginNote";
import { disconnectXAction } from "@/app/_actions/connectors";
import type { XConnection } from "../x-queries";
import { xSays } from "../words";

export function XSettings({ c, word }: { c: XConnection | null; word?: string }) {
  const note = xSays(word);
  if (!c && !note) return null;
  return (
    <li className="grid gap-2">
      {c && (
        <span className="rounded-[14px] bg-sunk px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="grid gap-0.5 min-w-0 flex-[1_1_240px]">
            <b className="text-[14px] font-semibold">X in the Studio</b>
            <span className="text-[12.5px] text-ink-2">@{c.username}: Pantara AI reads your X live when it helps and keeps none of it.{c.dms ? "" : " X did not allow direct messages: reconnect to read and send them."} Nothing is posted or sent until you press Post or Send.</span>
          </span>
          <ActForm action={disconnectXAction} submit="Turn off" tone="line" confirm={`Press again: Pantara stops reading @${c.username} and can no longer post for you.`}>{null}</ActForm>
        </span>
      )}
      <LoginNote note={note} />
    </li>
  );
}
