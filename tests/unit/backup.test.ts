import { describe, it, expect } from "vitest";
import { harmlessRestoreErrors, redactSecrets } from "@/core/backup";

describe("restore drill", () => {
  it("passes a restore whose only error is a newer client's session SET, and nothing else", () => {
    const v17on16 = 'pg_restore: error: could not execute query: ERROR:  unrecognized configuration parameter "transaction_timeout"\nCommand was: SET transaction_timeout = 0;\npg_restore: warning: errors ignored on restore: 1\n';
    expect(harmlessRestoreErrors(v17on16)).toBe(true);
    expect(harmlessRestoreErrors(v17on16 + 'pg_restore: error: could not execute query: ERROR:  relation "jobs" already exists\n')).toBe(false);
    expect(harmlessRestoreErrors("pg_restore: error: connection to server failed\n")).toBe(false);
    expect(harmlessRestoreErrors("")).toBe(false);
  });

  it("a connection string loses its password before it is stored", () => {
    expect(redactSecrets("pg_restore -d postgresql://pantara:hunter2@host/db")).toBe("pg_restore -d postgresql://pantara:***@host/db");
  });
});

