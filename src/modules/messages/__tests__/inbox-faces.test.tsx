// Every face in the inbox is a rounded square (user 2026-11-27: "rounded squares ... that includes the what needs an answer as well"),
// and What needs an answer wears Pantara AI's mark, as the Requests pane it opens does.
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { DEFAULT_FMT } from "@/core/when";
import { ConversationList } from "../ui/inbox/ConversationList";
import { RequestsPane } from "../ui/inbox/RequestsPane";
import { OutsidePane } from "../ui/inbox/OutsidePane";
import { Face } from "../ui/inbox/Face";
import type { Waiting } from "../inbox-queries";

const MARK = 'fill="var(--color-brand-deep)"'; // the ground of Pantara's mark (ui/Mark), itself a rounded square
const OLD_ROUND = /rounded-full bg-brand-soft/; // the round face the doors and pane heads wore before
const OK = () => ({ ok: true as const });
const head = (html: string) => html.slice(0, html.indexOf("</header>"));

describe("faces in the inbox are rounded squares", () => {
  it("What needs an answer wears Pantara AI's mark; Outside its shield, squared like a conversation's face", () => {
    const html = renderToStaticMarkup(<ConversationList all={[]} rows={[]} kind="" archived={false} hits={[]} tz={DEFAULT_FMT} now={0} me="me"
      requests={8} outside={2} summary={{ unread: 3, rooms: 24, oldest: "4w", href: "/inbox?view=requests" }} />);
    const doors = html.slice(html.indexOf('aria-label="Waiting on you"')).split("</ul>")[0]!;
    const [needs, outside] = doors.split("<li").slice(1);
    expect(needs).toContain("What needs an answer");
    expect(needs).toContain(MARK);
    expect(outside).toContain("Outside");
    expect(outside).toContain("border-radius:14px");
    expect(doors).not.toMatch(OLD_ROUND);
  });

  it("the Requests pane wears the door's mark, and the Outside pane its squared shield", () => {
    const waiting = Object.assign([], { total: 0, more: {} }) as Waiting;
    const requests = renderToStaticMarkup(<RequestsPane waiting={waiting} between={new Map()} acceptGates={new Map()} gate={OK} tz={DEFAULT_FMT} now={0} />);
    const outside = renderToStaticMarkup(<OutsidePane rows={[]} gate={OK} tz={DEFAULT_FMT} />);
    expect(head(requests)).toContain(MARK);
    expect(head(outside)).toContain("border-radius:11px");
    for (const h of [requests, outside]) expect(h).not.toMatch(OLD_ROUND);
  });

  it("a conversation's face is squared at every size, and the loading skeleton's faces with it", () => {
    for (const size of [52, 40, 32]) expect(renderToStaticMarkup(<Face kind="society" name="Bakers Guild" size={size} />)).toContain(`border-radius:${Math.round(size * 0.27)}px`);
    const skeleton = readFileSync("src/app/(member)/inbox/(list)/loading.tsx", "utf8");
    expect(skeleton).toContain("size-[52px] shrink-0 !rounded-[14px]");
    expect(skeleton).not.toMatch(/size-(\[52px\]|10) [^"]*!rounded-full/);
  });
});
