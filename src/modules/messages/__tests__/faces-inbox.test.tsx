import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { db } from "@/core/db/client";
import { conversationsFor } from "../queries";
import { waitingOn } from "../inbox-queries";
import { ConversationList } from "../ui/inbox/ConversationList";
import { WaitingCards } from "../ui/inbox/WaitingCards";
import { makeFaced } from "../../../../tests/setup/helpers";

const OK = () => ({ ok: true as const });

describe("faces in the inbox (Week 3 close, A2)", () => {
  it("a conversation with an Iron company and its request card name it in its ink; one with a company off the Race reads plain", async () => {
    const me = await makeFaced("Inbox Reader", true); const iron = await makeFaced("Iron Sender"); const off = await makeFaced("Plain Sender", true);
    const talk = async (other: string) => { const id = crypto.randomUUID(); await db().insertInto("conversations").values({ id, kind: "direct", last_message_at: new Date() }).execute(); await db().insertInto("conversation_members").values([{ conversation_id: id, company_id: me.co.id }, { conversation_id: id, company_id: other }]).execute(); return id; };
    const withIron = await talk(iron.co.id); const withOff = await talk(off.co.id);
    const rows = await conversationsFor(me.co.id);
    const list = (r: typeof rows) => renderToStaticMarkup(<ConversationList all={r} rows={r} kind="" archived={false} hits={[]} tz={me.actor.settings} now={Date.now()} me={me.co.id} requests={0} />);
    expect(list(rows.filter((r) => r.id === withIron)).match(/aria-label="Iron face"/g)).toHaveLength(1);
    expect(list(rows.filter((r) => r.id === withOff))).not.toContain('aria-label="Iron face"');
    for (const c of [iron, off]) await db().insertInto("requests").values({ id: crypto.randomUUID(), kind: "introduction", from_company_id: c.co.id, to_company_id: me.co.id, subject_type: "company", subject_id: c.co.id }).execute();
    const waiting = await waitingOn(me.co.id);
    const cards = (from: string) => renderToStaticMarkup(<WaitingCards items={Object.assign(waiting.filter((w) => w.from?.id === from), { total: 1, more: {} })} between={new Map()} acceptGates={new Map()} gate={OK} tz={me.actor.settings} now={Date.now()} />);
    expect(cards(iron.co.id)).toContain('aria-label="Iron face"');
    expect(cards(off.co.id)).not.toContain('aria-label="Iron face"');
  });
});
