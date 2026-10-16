// assistant.help: a question about a screen or a task, answered from the guide for anybody signed in (QA 2026-10-16).
import { describe, it, expect } from "vitest";
import { helpAnswer } from "../acts/help";

describe("assistant.help", () => {
  it("answers about the screen it was asked from, about a task by name, and refuses what no screen answers", () => {
    expect(helpAnswer("what can I do here?", "/money")?.text).toMatch(/^Money: /);
    expect(helpAnswer("what can I do here?", "/ops")?.name).toBeTruthy(); // an operator on /ops gets the operator overview
    expect(helpAnswer("how do I post a job?")?.href).toBe("/jobs/new");
    expect(helpAnswer("the market")?.href).toBe("/market");
    expect(helpAnswer("tell me a joke about bridges")).toBeNull();
  });
});
