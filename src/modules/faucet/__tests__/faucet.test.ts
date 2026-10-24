// faucet.claim (ADR-016): test USDC and test ETH on Arbitrum Sepolia, signed out, gated per wallet and per network address.
import { describe, it, expect, afterEach, vi } from "vitest";
import { db } from "@/core/db/client";
import { env, _resetEnvForTests } from "@/core/env";
import { setChainForTests, type Faucet } from "@/core/ports/chain";
import { claim } from "../acts/claim";

function fakeFaucet(left = { eth: 10n ** 18n, usdc: 1_000_000n * 1_000_000n }) {
  const sent: { to: string; eth: bigint; usdc: bigint }[] = [];
  const f: Faucet = {
    address: () => "0x00000000000000000000000000000000000000fa",
    async balances() { return left; },
    async send(to, eth, usdc) { sent.push({ to, eth, usdc }); left.eth -= eth; left.usdc -= usdc; return { ethTx: `0x${"e".repeat(64)}`, usdcTx: `0x${"c".repeat(64)}` }; },
  };
  return { f, sent, left };
}
const wallet = (n: number) => `0x${n.toString(16).padStart(40, "0")}`;
const claimed = () => db().selectFrom("events").select("data").where("name", "=", "faucet.claimed").execute();

afterEach(() => setChainForTests(null));

describe("the testnet faucet", () => {
  it("sends the set amounts of test USDC and ETH to the address given, signed out, and writes the claim down", async () => {
    const { f, sent } = fakeFaucet(); setChainForTests({ faucet: f });
    const out = await claim({ address: wallet(0xa1), ip: "203.0.113.1" }, { actor: null });
    expect(out).toMatchObject({ ok: true, shows: { ethTx: `0x${"e".repeat(64)}`, usdcTx: `0x${"c".repeat(64)}` } });
    expect(sent).toEqual([{ to: "0x00000000000000000000000000000000000000A1", eth: 10n ** 15n, usdc: BigInt(env().FAUCET_USDC) * 1_000_000n }]);
    expect((await claimed()).map((r) => (r.data as { address: string }).address)).toEqual(["0x00000000000000000000000000000000000000A1"]);
  });

  it("one claim a day per wallet, three per network address; a caller cannot pass what was sent", async () => {
    const { f, sent } = fakeFaucet(); setChainForTests({ faucet: f });
    expect((await claim({ address: wallet(0xb1), ip: "203.0.113.2" }, { actor: null })).ok).toBe(true);
    expect(await claim({ address: wallet(0xb1), ip: "203.0.113.9" }, { actor: null })).toMatchObject({ ok: false, code: "rate-limited" });
    expect((await claim({ address: wallet(0xb2), ip: "203.0.113.2" }, { actor: null })).ok).toBe(true);
    expect((await claim({ address: wallet(0xb3), ip: "203.0.113.2" }, { actor: null })).ok).toBe(true);
    expect(await claim({ address: wallet(0xb4), ip: "203.0.113.2" }, { actor: null })).toMatchObject({ ok: false, code: "rate-limited" });
    expect(sent).toHaveLength(3);
    const forged = await claim({ address: wallet(0xb5), ip: "203.0.113.3", sent: { ethTx: "0xforged", usdcTx: "0xforged" } }, { actor: null });
    expect(forged).toMatchObject({ ok: true, shows: { ethTx: `0x${"e".repeat(64)}` } });
  });

  it("refuses a bad address, a dry faucet, and a host with no faucet, sending nothing", async () => {
    const { f, sent } = fakeFaucet({ eth: 10n ** 15n, usdc: 10n ** 12n }); setChainForTests({ faucet: f }); // ETH for one claim, not the two kept back
    expect(await claim({ address: "0x1234", ip: null }, { actor: null })).toMatchObject({ ok: false, code: "input", field: "address" });
    expect(await claim({ address: wallet(0xc1), ip: null }, { actor: null })).toMatchObject({ ok: false, code: "faucet-empty" });
    setChainForTests(null);
    expect(await claim({ address: wallet(0xc2), ip: null }, { actor: null })).toMatchObject({ ok: false, code: "faucet-off" });
    expect(sent).toEqual([]);
  });

  it("refuses to start with a faucet key on Arbitrum One", () => {
    try {
      vi.stubEnv("ESCROW_CHAIN_ID", "42161"); vi.stubEnv("FAUCET_PRIVATE_KEY", `0x${"1".repeat(64)}`); _resetEnvForTests();
      expect(() => env()).toThrow("FAUCET_PRIVATE_KEY gives money away: it runs only on Arbitrum Sepolia");
    } finally { vi.unstubAllEnvs(); _resetEnvForTests(); }
  });
});
