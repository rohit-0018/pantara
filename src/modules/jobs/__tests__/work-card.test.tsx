import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// the link's other attributes pass through: the pair page's icon carries its name in aria-label
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { WithWhom } from "../ui/work/Counterparty";

describe("a My Work card opens the counterparty's record or the page shared with them in one press (27 S-13)", () => {
  it("names the other side with its record and links the pair page", () => {
    // @spec L272, L423
    // the card's head (2026-11-25: drawn as a Market post's), with its mark and name both opening the record
    const html = renderToStaticMarkup(<WithWhom name="Kestrel Audits" handle="kestrel" mark={null} />);
    expect(html).toContain('href="/record/kestrel"');
    expect(html).toContain('href="/with/kestrel"');
    expect(html).toContain("between you");
  });

  it("without a handle there is no link to a page that cannot exist", () => {
    const html = renderToStaticMarkup(<WithWhom name="Kestrel Audits" handle={null} mark={null} />);
    expect(html).toContain("Kestrel Audits");
    expect(html).not.toContain("href=");
  });
});
