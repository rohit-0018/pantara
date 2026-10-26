import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { db } from "@/core/db/client";
import { feed } from "../queries";
import { wireExtras } from "../wire-queries";
import { WirePost } from "../ui/wire/WirePost";
import { makeFaced } from "../../../../tests/setup/helpers";

const IRON = 'aria-label="Iron face"';

describe("faces on the Wire (Week 3 close, A2)", () => {
  it("the post author, a reply's author and a quoted author wear Iron; a company off the Race reads plain", async () => {
    const topic = `fw${crypto.randomUUID().slice(0, 6).replace(/-/g, "")}`;
    const iron = await makeFaced("Iron Writer"); const off = await makeFaced("Plain Writer", true);
    const say = async (c: typeof iron, extra: Record<string, unknown> = {}) => { const id = crypto.randomUUID(); await db().insertInto("posts").values({ id, company_id: c.co.id, person_id: c.p.id, body: "On the bridge audit", topic, ...extra }).execute(); return id; };
    const ironPost = await say(iron); const offPost = await say(off);
    const quote = await say(off, { quote_of_id: ironPost });
    await say(iron, { parent_id: offPost, topic: null });
    const posts = await feed({ kind: "topic", topic }, off.actor);
    const { replies } = await wireExtras(posts, off.actor);
    const html = (id: string) => { const p = posts.find((x) => x.id === id)!; return renderToStaticMarkup(<WirePost p={p} actor={off.actor} replies={replies.get(id) ?? []} served={Date.now()} />); };
    expect(html(ironPost)).toContain(IRON); // the author
    expect(html(quote)).toContain(IRON); // the quoted author
    expect(html(offPost)).toContain(IRON); // the reply under it
    expect(renderToStaticMarkup(<WirePost p={posts.find((x) => x.id === offPost)!} actor={off.actor} served={Date.now()} />)).not.toContain(IRON);
  });
});
