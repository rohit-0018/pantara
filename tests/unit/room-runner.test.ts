import { describe, it, expect } from "vitest";
import { isRunner, RUNNER_ROLES } from "@/modules/societies/roles";
describe("who runs a room, said once (26 Q-13)", () => {
  it("the owner company and its admins run a room; a member, nobody or an unknown role does not", () => {
    expect(RUNNER_ROLES).toEqual(["owner", "admin"]);
    expect(["owner", "admin", "member", null, undefined, ""].map(isRunner)).toEqual([true, true, false, false, false, false]);
  });
});
