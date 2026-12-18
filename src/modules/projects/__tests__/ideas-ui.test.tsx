// @spec design/51 · a manager past the limit leaves it waiting: only the owner's form carries the yes (QA 18 Dec E-PP3)
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/project-page", () => ({ doIdeaAction: async () => ({ ok: true }), dismissIdeaAction: async () => ({ ok: true }) }));

import { Ideas, type IdeaView } from "../ui/Ideas";

const idea: IdeaView = { id: "i-1", noticed: "No title.", evidence: "Website check", evidenceHref: null, sure: "high", move: "Fix the title", costMinor: 50000n, costCredits: null, currency: "GBP", expected: "It passes", potName: null, who: "people", whoWhy: "A developer", state: "waiting" };

describe("a waiting idea's Do it", () => {
  it("carries the yes past the limits for the owner only", () => {
    const html = (isOwner: boolean) => renderToStaticMarkup(<Ideas ideas={[idea]} plans={[]} canEdit isOwner={isOwner} gate={{ ok: true }} />);
    expect(html(true)).toContain('name="approve"');
    expect(html(false)).not.toContain('name="approve"');
  });
});
