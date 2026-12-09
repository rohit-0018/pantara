// Channels (design/42 C1; the client: "an umbrella CRM that connects to X, Telegram, Granola/Plaid, WhatsApp, Instagram, LinkedIn, Substack"):
// each channel, how many of your contacts are on it, what works with it today, and asking for its live connection, which waits on each
// platform's API access (OPEN-ASKS C-1). Said plainly: nothing here reads your accounts yet.
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { ActForm } from "@/ui/ActForm";
import { channelsOf } from "@/modules/crm/queries";
import { askChannelAction } from "@/app/_actions/crm";
import { CHANNEL_NAME } from "@/modules/crm/schema";
import { Head } from "@/modules/crm/ui/Head";
import { ChannelMark } from "@/modules/crm/ui/marks";

export const metadata = { title: "Channels" };

const LIST = [
  { ch: "pantara", today: "Connected. Messages with a contact's company join their timeline by themselves; replies send from the contact's page." },
  { ch: "x", today: "Add handles; replies open their X profile with your words copied. Posts and DMs flowing in wait on X's API." },
  { ch: "telegram", today: "Add handles; replies open Telegram with your words in it." },
  { ch: "whatsapp", today: "Import numbers from your phone's .vcf; replies open WhatsApp with your words in it." },
  { ch: "linkedin", today: "Import your Connections.csv; replies open their profile with your words copied." },
  { ch: "instagram", today: "Add handles; replies open an Instagram DM with your words copied." },
  { ch: "substack", today: "Add their Substack; log what they publish as an article for Reading." },
  { ch: "email", today: "Import from Google or Outlook; replies open your mail with your words in it." },
  { ch: "granola", today: "Paste a Granola note on a contact: any email, phone or profile link in it is added to them." },
  { ch: "plaid", today: "A bank feed, not a contact channel: for money, once Pantara reads payments." },
] as const;

export default async function Channels() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/contacts/channels");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Contacts" />;
  const ch = await channelsOf(actor);
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      <Head here="channels" title="Channels" sub="Every channel your contacts are on, in one place" />
      <ul className="grid gap-3 md:grid-cols-2">
        {LIST.map(({ ch: c, today }) => {
          const n = c === "pantara" || c === "plaid" ? null : ch.counts[c] ?? 0;
          const asked = ch.asked.has(c);
          const team = ch.team[c] ?? 0;
          return (
            <li key={c} className="crm-block !pb-4">
              <div className="flex items-center gap-3">
                <ChannelMark channel={c} size={40} />
                <div className="grid min-w-0 flex-1"><b className="text-[16px]">{CHANNEL_NAME[c]}</b><span className="text-[13px] text-ink-3">{n === null ? (c === "pantara" ? "Your inbox" : "Bank feed") : `${n} ${n === 1 ? "contact" : "contacts"}`}</span></div>
                <span className={`text-[12px] font-bold rounded-full px-2.5 py-1 ${c === "pantara" ? "bg-[color:var(--color-verified-room)] text-[color:var(--color-verified-deep)]" : "bg-sunk text-ink-2"}`}>{c === "pantara" ? "Connected" : "Not connected"}</span>
              </div>
              <p className="text-[14px] text-ink-2 leading-[1.5]">{today}</p>
              {c !== "pantara" && (asked ? <p className="text-[13px] text-ink-3">You asked for {CHANNEL_NAME[c]} to be connected{team > 1 ? `, with ${team - 1} of your team` : ""}. You will hear when it opens.</p> : (
                <ActForm action={askChannelAction} submit={`Ask for ${CHANNEL_NAME[c]}`} tone="line" className="[&>div]:mt-0"><input type="hidden" name="channel" value={c} /></ActForm>
              ))}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
