import { describe, it, expect, vi } from "vitest";

vi.mock("next/link", async () => {
  const { createElement: h } = await import("react");
  return { default: ({ href, children, ...p }: { href: string; children?: React.ReactNode }) => h("a", { href, ...p }, children) };
});

import { bestFirst } from "../ui/Hits";
import type { Hit } from "../queries";

const hit = (kind: Hit["kind"], exact = false): Hit => ({ kind, id: crypto.randomUUID(), title: kind, snippet: "", href: "/", rank: 0.1, exact });

describe("search groups lead with the best match (25 T-21, T-23)", () => {
  it("the group holding a hit the box named comes first; otherwise the usual order stands", () => {
    const jobs = { key: "jobs", hits: [hit("job")] }; const companies = { key: "companies", hits: [hit("company"), hit("company", true)] }; const posts = { key: "posts", hits: [hit("post")] };
    expect(bestFirst([jobs, companies, posts]).map((g) => g.key)).toEqual(["companies", "jobs", "posts"]);
    expect(bestFirst([jobs, { key: "companies", hits: [hit("company")] }, posts]).map((g) => g.key)).toEqual(["jobs", "companies", "posts"]);
    expect(bestFirst([{ key: "jobs", hits: [hit("job", true)] }, companies]).map((g) => g.key)).toEqual(["jobs", "companies"]); // a typed code leads
  });
});
