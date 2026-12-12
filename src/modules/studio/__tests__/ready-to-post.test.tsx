// @spec client call 2026-12-07 · completion checks for posts: social posts Pantara AI writes are each laid out under '### Post N · Platform'
// and checked against the platform before they are published: length, hashtags, and any placeholder left in.
import { describe, it, expect, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type WorkRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { workSystem } from "@/core/engine/work";
import { postsOf, postsLine, platformOf, POSTS_PARTS } from "@/core/engine/posts";
import { quoteAiWork, runAiWork } from "../acts/ai-work";
import { doAiWork } from "../jobs";
import { ReadyToPost } from "../ui/ReadyToPost";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

afterEach(() => { setEngineForTests(null); });

const PIECE = `Four posts for launch week.

## The plan
Post on weekdays at 9.

### Post 1 · LinkedIn · Monday
We open on Monday: bookkeeping for small UK firms, done every month for a fixed fee. https://harbor.example

### Post 2 · X
${"Fixed-fee books, every month. ".repeat(10).trim()} https://harbor.example/a/very/long/path/that/x/counts/as/twenty-three/characters

### Post 3 · Instagram · Wednesday
Meet the team behind your books. Book a call at [link]. #bookkeeping #smallbusiness #leeds #accounting #tax #uk

---

### Post 4 · Mastodon
Hello fediverse.

## Why these
Short notes.`;

describe("the posts a piece lays out", () => {
  const posts = postsOf(PIECE);
  it("reads each post under its heading, its platform and day, and nothing past the next heading or a closing rule", () => {
    expect(posts.map((p) => [p.n, p.platform, p.when])).toEqual([[1, "LinkedIn", "Monday"], [2, "X", null], [3, "Instagram", "Wednesday"], [4, "Mastodon", null]]);
    expect(posts[0]!.text).toBe("We open on Monday: bookkeeping for small UK firms, done every month for a fixed fee. https://harbor.example");
    expect(posts[2]!.text.endsWith("#uk")).toBe(true);
    expect(posts[3]!.text).toBe("Hello fediverse.");
  });
  it("a post within its platform's limits with nothing to fill in is ready", () => {
    expect(posts[0]!.problems).toEqual([]);
    expect(posts[0]!.limit).toBe(3000);
  });
  it("X counts a link as 23 characters, and a post over 280 fails with both figures", () => {
    const x = posts[1]!;
    expect(x.chars).toBe([..."Fixed-fee books, every month. ".repeat(10).trim()].length + 1 + 23);
    expect(x.problems).toEqual([`${x.chars} characters: X takes 280 at most.`]);
  });
  it("too many hashtags and a placeholder left in are each said", () => {
    expect(posts[2]!.problems).toEqual(["6 hashtags: Instagram takes 5 at most.", "A placeholder is left in: \"[link]\"."]);
  });
  it("a platform Pantara does not know is said, never guessed", () => {
    expect(posts[3]!.problems).toEqual(["\"Mastodon\" is not a platform Pantara checks, so its limits were not read."]);
  });
  it("a markdown link is no placeholder; {{x}}, <INSERT LINK>, TBC and 'insert your link' are", () => {
    const one = (t: string) => postsOf(`### Post 1 · LinkedIn\n${t}`)[0]!.problems;
    expect(one("Read [our story](https://harbor.example/story).")).toEqual([]);
    for (const t of ["Join us on {{date}}.", "Sign up: <INSERT LINK>", "Opening date TBC.", "Insert your link here."]) expect(one(t)).toHaveLength(1);
    expect(one("")).toEqual(["The post is empty."]);
  });
  it("platforms are read as people write them; a piece with no post headings has no posts", () => {
    expect(["Twitter", "linkedin", "Instagram Reel", "FB", "TikTok caption", "Google Business Profile"].map((s) => platformOf(s)?.id)).toEqual(["x", "linkedin", "instagram", "facebook", "tiktok", "google"]);
    expect(postsOf("# A plan\n\n## Posts\nPost on Mondays.")).toEqual([]);
    expect(postsOf(null)).toEqual([]);
  });
  it("the line says how many are ready", () => {
    expect(postsLine(posts)).toBe("1 of 4 posts ready to publish; 3 need a fix first.");
    expect(postsLine([posts[0]!])).toBe("All 1 post is ready to publish.");
  });
});

describe("what Pantara AI is told", () => {
  it("a social-content piece is asked for the headings and the limits the check reads; other pieces are not", () => {
    expect(workSystem(false, false, false, false, undefined, false, false, true)).toContain(POSTS_PARTS);
    expect(POSTS_PARTS).toContain("'### Post N · Platform'");
    expect(POSTS_PARTS).toContain("X (at most 280 characters)");
    expect(POSTS_PARTS).toContain("Instagram (at most 2,200 characters, 5 hashtags)");
    expect(workSystem(false, false)).not.toContain("### Post N");
    expect(workSystem(true, false, false, false, undefined, false, false, true)).not.toContain("### Post N"); // a drawing is no post list
  });

  it("a social-content row runs with posts on, a research row without", async () => {
    const seen: WorkRequest[] = [];
    setEngineForTests({ ...rulesEngine, name: "claude", async work(r) { seen.push(r); return { outcome: "answered", title: "Posts", body: PIECE, svg: null, sources: [], usage: { inputTokens: 1, outputTokens: 1, model: "claude-sonnet-5-5" } }; } } as DecisionEngine);
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const row = (seq: number, title: string, kind: string, fieldId: string) => ({ seq, title, fieldId, typeCode: null, price: null, currency: "GBP", criteria: ["Posts"], scope: null, phase: "build", dependsOn: [], postedJobId: null, by: "ai", ai: { can: true, kind, what: title } });
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Launch the books service", state: "draft", rows: JSON.stringify([row(1, "Social media content", "social content", "GR"), row(2, "Research 2", "research report", "DS")]) }).execute();
    for (const seq of [1, 2]) {
      const q = shows(await quoteAiWork({ planId, seq }, { actor }));
      const run = shows(await runAiWork({ quoteId: q.quoteId }, { actor }));
      await doAiWork(run.workId);
      for (let i = 0; i < 100 && (await db().selectFrom("studio_ai_works").select("state").where("id", "=", run.workId).executeTakeFirstOrThrow()).state === "running"; i++) await new Promise((r) => setTimeout(r, 50));
    }
    expect(seen.map((r) => [r.title, !!r.posts])).toEqual([["Social media content", true], ["Research 2", false]]);
  });
});

describe("the Ready to post list", () => {
  it("shows each post with its count and what to fix; nothing at all for a piece without posts", () => {
    const html = renderToStaticMarkup(<ReadyToPost posts={postsOf(PIECE)} />);
    expect(html).toContain('<h2 id="posts-h"');
    expect(html).toContain(">Ready to post</h2>");
    expect(html).toContain("1 of 4 posts ready to publish; 3 need a fix first.");
    expect(html.match(/<li class="rounded/g)).toHaveLength(4);
    expect(html).toContain("Post 1 · LinkedIn");
    expect(html).toContain("107 of 3,000 characters");
    expect(html).toContain("Ready: within LinkedIn&#x27;s limits");
    expect(html).toContain("6 hashtags: Instagram takes 5 at most.");
    expect(html.match(/>Copy<\/button>/g)).toHaveLength(4);
    expect(renderToStaticMarkup(<ReadyToPost posts={[]} />)).toBe("");
  });
});
