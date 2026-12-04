// Settings: one Google row (owner 2026-12-05): signing in with Google, and the Gmail the Studio uses (client chat 2026-12-02).
import { ActForm } from "@/ui/ActForm";
import { LoginNote } from "@/modules/accounts/ui/LoginNote";
import { ProviderMark } from "@/modules/accounts/ui/ProviderButtons";
import { disconnectGoogleAction } from "@/app/_actions/connectors";
import { disconnectLoginAction } from "@/app/_actions/settings";
import type { GoogleConnection } from "../queries";
import { googleSays } from "../words";

const button = "inline-flex items-center h-10 px-4 rounded-full border border-line bg-surface text-[13.5px] font-semibold hover:bg-sunk focus-visible:outline-2 focus-visible:outline-brand";
const dark = "inline-flex items-center h-10 px-4 rounded-full bg-ink text-paper text-[13.5px] font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const pill = (on: boolean, warn = false) => `shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${warn ? "bg-delivered-room text-disputed-deep" : on ? "bg-brand-soft text-brand-ink" : "bg-sunk text-ink-2"}`;

type SignIn = { offered: boolean; linked: boolean; email: string | null; note: { tone: "ok" | "no"; says: string } | null };

export function GoogleSettings({ c, word, signIn }: { c: GoogleConnection | null; word?: string; signIn: SignIn }) {
  const connect = "/api/connectors/google?to=%2Fsettings%23connectors";
  const who = c?.email ?? signIn.email;
  const studio = !c ? "Off" : c.state === "reconnect" ? "Needs reconnecting" : "On";
  return (
    <div id="connectors" className="grid gap-3 px-5 py-4 md:px-6 scroll-mt-20">
      <div className="flex items-center gap-3 min-w-0">
        <ProviderMark id="google" />
        <span className="grid min-w-0"><b className="text-[15px] font-[650]">Google</b><span className="text-[13px] text-ink-2 truncate">{who ?? "Not connected"}</span></span>
        {!c && <a href={connect} className={`${dark} ml-auto`}>Connect Google</a>}
      </div>
      <ul className="grid gap-2">
        <li className="rounded-[14px] bg-sunk px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="grid gap-0.5 min-w-0 flex-[1_1_240px]">
            <span className="flex items-center gap-2"><b className="text-[14px] font-semibold">Gmail in the Studio</b><span className={pill(studio === "On", studio === "Needs reconnecting")}>{studio}</span></span>
            <span className="text-[12.5px] text-ink-2">{c?.state === "reconnect" ? "Google stopped Pantara's access. Reconnect to go on." : "Pantara AI reads your mail when you ask and sends nothing until you press Send. Yours alone, not your company's."}</span>
          </span>
          {c?.state === "reconnect" && <a href={connect} className={button}>Reconnect</a>}
          {c && <ActForm action={disconnectGoogleAction} submit="Turn off" tone="line" confirm={`Press again: Pantara AI stops reading and drafting ${c.email}'s mail.`}>{null}</ActForm>}
        </li>
        {(signIn.offered || signIn.linked) && (
          <li className="rounded-[14px] bg-sunk px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="grid gap-0.5 min-w-0 flex-[1_1_240px]">
              <span className="flex items-center gap-2"><b className="text-[14px] font-semibold">Sign in with Google</b><span className={pill(signIn.linked)}>{signIn.linked ? "On" : "Off"}</span></span>
              <span className="text-[12.5px] text-ink-2">{signIn.linked ? "One click to sign in. Your second factor still applies." : "Turns on by itself when you connect Google above."}</span>
            </span>
            {signIn.linked
              ? <ActForm action={disconnectLoginAction} submit="Turn off" tone="line" confirm="Press again: Google stops signing you in."><input type="hidden" name="provider" value="google" /></ActForm>
              : signIn.offered && c && <a href="/api/auth/google?intent=link" className={button}>Turn on</a>}
          </li>
        )}
      </ul>
      <LoginNote note={googleSays(word) ?? signIn.note} />
    </div>
  );
}
