import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { search } from "../queries";
import { hitDetails } from "../find-queries";
import { Hits } from "../ui/Hits";
import { makeFaced } from "../../../../tests/setup/helpers";

describe("faces in search results (Week 3 close, A2)", () => {
  it("a company hit on the Race with Iron is named in its ink; one off the Race reads plain", async () => {
    const tag = `Fq${crypto.randomUUID().slice(0, 6).replace(/-/g, "")}`;
    const iron = await makeFaced(`${tag} Iron`); const off = await makeFaced(`${tag} Plain`, true);
    const r = await search(tag, off.actor, { kinds: ["companies"] });
    expect(Object.fromEntries(r.companies.map((h) => [h.id, h.face]))).toEqual({ [iron.co.id]: "Iron", [off.co.id]: null });
    const d = await hitDetails(r, off.actor);
    const html = (id: string) => renderToStaticMarkup(<Hits r={{ ...r, companies: r.companies.filter((h) => h.id === id) }} d={d} />);
    expect(html(iron.co.id)).toContain('aria-label="Iron face"');
    expect(html(off.co.id)).not.toContain('aria-label="Iron face"');
  });
});
