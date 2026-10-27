import { describe, it, expect, vi, afterEach } from "vitest";
import { createServer, type AddressInfo } from "node:net";
import { db, tx } from "@/core/db/client";
import { _resetEnvForTests } from "@/core/env";
import { takeFile } from "@/core/files";
import { clamdScan, scanUpload, scanningOn } from "@/core/scan";
import { uploadDocument } from "@/modules/records/acts/documents";
import { actorFor, makeCompany, makePerson } from "../setup/helpers";

const PDF = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(64, 2)]);
const EICAR = ["X5O!P%@AP[4\\PZX54(P^)7CC)7}$", "EICAR-STANDARD-", "ANTIVIRUS-TEST-FILE!$H+H*"].join(""); // in parts, so this file is not flagged itself
const LIVE = process.env.CLAMAV_HOST; // the integration test runs only against a real clamd: CLAMAV_HOST=127.0.0.1 npx vitest run tests/unit/scan.test.ts

function scanningAt(host: string | undefined, port?: number) {
  vi.stubEnv("CLAMAV_HOST", host ?? ""); if (port) vi.stubEnv("CLAMAV_PORT", String(port)); _resetEnvForTests();
}
afterEach(() => { vi.unstubAllEnvs(); _resetEnvForTests(); });

/** A stand-in clamd: reads INSTREAM's 4-byte big-endian frames up to the zero-length one, then says FOUND when it saw the marker. */
async function fakeClamd(): Promise<{ port: number; seen: Buffer[]; close: () => void }> {
  const seen: Buffer[] = [];
  const server = createServer((s) => {
    let buf = Buffer.alloc(0); let body = Buffer.alloc(0); let started = false;
    s.on("data", (d) => {
      buf = Buffer.concat([buf, d]);
      if (!started) { if (buf.length < 10) return; expect(buf.subarray(0, 10).toString()).toBe("zINSTREAM\0"); buf = buf.subarray(10); started = true; }
      while (buf.length >= 4) {
        const n = buf.readUInt32BE(0);
        if (n === 0) { seen.push(body); s.end(body.includes("EVIL") ? "stream: Fake.Evil FOUND\0" : "stream: OK\0"); return; }
        if (buf.length < 4 + n) return;
        body = Buffer.concat([body, buf.subarray(4, 4 + n)]); buf = buf.subarray(4 + n);
      }
    });
  });
  await new Promise<void>((go) => server.listen(0, "127.0.0.1", go));
  return { port: (server.address() as AddressInfo).port, seen, close: () => server.close() };
}

describe("uploads are scanned for malware when a clamd is set (SPEC l.73; Q25)", () => {
  it("off: an upload is stored unscanned, never claimed clean", async () => {
    scanningAt(undefined);
    expect(scanningOn()).toBe(false);
    const f = await tx(async (t) => takeFile(t, PDF, { kind: "document" }));
    expect(await db().selectFrom("files").select(["scan_result", "scanned_at"]).where("id", "=", f.id).executeTakeFirstOrThrow()).toEqual({ scan_result: "unscanned", scanned_at: null });
  });

  it("on: clamd is spoken to in INSTREAM frames, a clean file is stored clean, an infected one is refused and nothing is stored", async () => {
    const clamd = await fakeClamd();
    try {
      scanningAt("127.0.0.1", clamd.port);
      const big = Buffer.concat([PDF, Buffer.alloc(200_000, 7)]); // more than one 64 KB frame
      const f = await tx(async (t) => takeFile(t, big, { kind: "document" }));
      expect(clamd.seen[0]!.equals(big)).toBe(true);
      expect(await db().selectFrom("files").select("scan_result").where("id", "=", f.id).executeTakeFirstOrThrow()).toEqual({ scan_result: "clean" });
      const p = await makePerson(); const co = await makeCompany(p.id);
      const before = Number((await db().selectFrom("files").select((eb) => eb.fn.countAll<number>().as("n")).executeTakeFirstOrThrow()).n);
      const r = await uploadDocument({ kind: "certificate", title: "Cert", file: Buffer.concat([PDF, Buffer.from("EVIL")]) }, { actor: await actorFor(p.id, co.id, "owner") });
      expect(r).toMatchObject({ ok: false, code: "file-infected" });
      if (!r.ok) expect(r.says).toContain("Fake.Evil");
      expect(Number((await db().selectFrom("files").select((eb) => eb.fn.countAll<number>().as("n")).executeTakeFirstOrThrow()).n)).toBe(before);
    } finally { clamd.close(); }
  });

  it("on but clamd cannot be reached: the upload is refused, fail closed", async () => {
    const gone = await fakeClamd(); gone.close(); // a port nothing listens on any more
    scanningAt("127.0.0.1", gone.port);
    await expect(scanUpload(PDF)).rejects.toMatchObject({ code: "scan-unavailable" });
  });

  it.skipIf(!LIVE)("a real clamd finds EICAR and passes a clean file", async () => {
    scanningAt(LIVE, Number(process.env.CLAMAV_PORT ?? 3310));
    expect(await clamdScan(Buffer.from(EICAR), LIVE!, Number(process.env.CLAMAV_PORT ?? 3310))).toMatch(/Eicar/i);
    await expect(scanUpload(Buffer.from(EICAR))).rejects.toMatchObject({ code: "file-infected" });
    expect(await scanUpload(PDF)).toBe("clean");
    const f = await tx(async (t) => takeFile(t, PDF, { kind: "document" }));
    expect((await db().selectFrom("files").select("scan_result").where("id", "=", f.id).executeTakeFirstOrThrow()).scan_result).toBe("clean");
  });
});
