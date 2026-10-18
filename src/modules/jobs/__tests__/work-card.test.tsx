import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

import { Counterparty } from "../ui/work/Counterparty";

describe("a My Work card opens the counterparty's record or the page shared with them in one press (27 S-13)", () => {
  it("names the other side with its record and links the pair page", () => {
    // @spec L272, L423
    const html = renderToStaticMarkup(<Counterparty label="taken by" name="Kestrel Audits" handle="kestrel" />);
    expect(html).toContain('href="/record/kestrel"');
    expect(html).toContain('href="/with/kestrel"');
    expect(html).toContain("between you");
  });

  it("without a handle there is no link to a page that cannot exist", () => {
    const html = renderToStaticMarkup(<Counterparty label="taken by" name="Kestrel Audits" handle={null} />);
    expect(html).toContain("Kestrel Audits");
    expect(html).not.toContain("href=");
  });
});
