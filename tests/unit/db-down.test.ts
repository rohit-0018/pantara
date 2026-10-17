import { describe, it, expect } from "vitest";
import { isDbDown } from "@/core/db/down";

describe("telling a database outage from any other failure", () => {
  it("knows a refused, reset or shutting-down connection, and nothing else", () => {
    // G.md D6: an outage must read "the database did not answer", every other crash stays the generic page
    expect(isDbDown(Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:5432"), { code: "ECONNREFUSED" }))).toBe(true);
    expect(isDbDown(Object.assign(new AggregateError([Object.assign(new Error("x"), { code: "ECONNREFUSED" })], ""), {}))).toBe(true);
    expect(isDbDown(Object.assign(new Error("terminating connection due to administrator command"), { code: "57P01" }))).toBe(true);
    expect(isDbDown(new Error("Connection terminated unexpectedly"))).toBe(true);
    expect(isDbDown(new Error("wrapped", { cause: Object.assign(new Error("y"), { code: "08006" }) }))).toBe(true);
    expect(isDbDown(Object.assign(new Error("invalid byte sequence for encoding UTF8: 0x00"), { code: "22021" }))).toBe(false);
    expect(isDbDown(new TypeError("Cannot read properties of undefined"))).toBe(false);
    expect(isDbDown(null)).toBe(false);
  });
});
