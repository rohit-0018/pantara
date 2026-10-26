// Malware scanning of uploads: ClamAV's clamd over TCP (INSTREAM), on when CLAMAV_HOST is set, and fail closed when on (SPEC l.73).
import { connect } from "node:net";
import { env } from "./env";
import { Refused } from "./errors";
import { log } from "./log";

const CHUNK = 64 * 1024;
const TIMEOUT_MS = 30_000;

/** clamd's verdict on these bytes: null when clean, else the signature it found. Throws when clamd cannot be reached or answers otherwise. */
export function clamdScan(body: Buffer, host: string, port: number, timeoutMs = TIMEOUT_MS): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const sock = connect({ host, port });
    let reply = Buffer.alloc(0);
    let done = false;
    const finish = (err: Error | null, found?: string | null) => { if (done) return; done = true; sock.destroy(); if (err) reject(err); else resolve(found ?? null); };
    sock.setTimeout(timeoutMs, () => finish(new Error("clamd did not answer in time")));
    sock.on("error", (e) => finish(e));
    sock.on("close", () => finish(new Error("clamd closed the connection without an answer")));
    sock.on("data", (d) => {
      reply = Buffer.concat([reply, d]);
      const end = reply.indexOf(0);
      if (end < 0) return;
      const said = reply.subarray(0, end).toString("utf8").trim();
      const found = /^stream: (.+) FOUND$/.exec(said);
      if (said === "stream: OK") finish(null, null);
      else if (found) finish(null, found[1]!);
      else finish(new Error(`clamd answered: ${said.slice(0, 200)}`));
    });
    sock.on("connect", () => {
      sock.write("zINSTREAM\0");
      for (let at = 0; at < body.length; at += CHUNK) {
        const part = body.subarray(at, at + CHUNK);
        const size = Buffer.alloc(4); size.writeUInt32BE(part.length);
        sock.write(size); sock.write(part);
      }
      sock.write(Buffer.alloc(4)); // a zero-length chunk ends the stream
    });
  });
}

export const scanningOn = () => !!env().CLAMAV_HOST;

/** An upload's scan_result: "clean" once clamd passed it, "unscanned" while scanning is off. Infected, or not checkable while on, it is refused. */
export async function scanUpload(body: Buffer): Promise<"clean" | "unscanned"> {
  const { CLAMAV_HOST: host, CLAMAV_PORT: port } = env();
  if (!host) return "unscanned";
  let found: string | null;
  try { found = await clamdScan(body, host, port); } catch (e) {
    log.warn({ err: e instanceof Error ? e.message : String(e) }, "clamd could not check an upload; it was refused");
    throw new Refused("The file could not be checked for viruses just now, so it was not taken. Try again in a minute.", "scan-unavailable");
  }
  if (found) {
    log.warn({ signature: found, bytes: body.length }, "clamd found malware in an upload; it was refused");
    throw new Refused(`The file was not taken: the virus check found ${found} in it. Check the file on your computer before sending it again.`, "file-infected");
  }
  return "clean";
}
