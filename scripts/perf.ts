// perf — the performance budget (design/12 week 4 day 4): p95 time-to-first-byte under 600 ms on the five rail places,
// measured against a production build with the demo dataset loaded. TTFB on localhost is server time plus nothing.
//   npm run perf -- http://localhost:3100 <cookie-name>=<value>
// The cookie is a signed-in session; without one the member pages redirect, which is fast and proves nothing.
export {};
const base = process.argv[2] ?? "http://localhost:3100";
const cookie = process.argv[3] ?? "";
const PLACES = ["/", "/market", "/work", "/inbox", "/wire"];
const BUDGET_MS = 600, WARM = 3, N = 25;

const pct = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]!; };
async function once(path: string): Promise<{ ms: number; status: number; redirected: boolean }> {
  const t0 = performance.now();
  const r = await fetch(base + path, { headers: cookie ? { cookie } : {}, redirect: "manual" });
  const ms = performance.now() - t0; // headers in hand: the server has rendered
  await r.arrayBuffer();
  return { ms, status: r.status, redirected: r.status >= 300 && r.status < 400 };
}

let over = false;
const lines = ["place\tstatus\tp50 ms\tp95 ms\tmax ms"];
for (const path of PLACES) {
  for (let i = 0; i < WARM; i++) await once(path);
  const xs: number[] = []; let status = 0; let redirected = false;
  for (let i = 0; i < N; i++) { const r = await once(path); xs.push(r.ms); status = r.status; redirected = r.redirected; }
  const p95 = pct(xs, 95);
  if (redirected) { console.error(`${path} redirected (${status}): the cookie is not a signed-in session`); process.exitCode = 1; }
  if (p95 > BUDGET_MS) over = true;
  lines.push(`${path}\t${status}\t${pct(xs, 50).toFixed(0)}\t${p95.toFixed(0)}\t${Math.max(...xs).toFixed(0)}`);
}
console.log(lines.join("\n"));
console.log(over ? `perf: over budget (p95 > ${BUDGET_MS} ms)` : `perf: within budget (p95 ≤ ${BUDGET_MS} ms on ${PLACES.length} places, ${N} requests each)`);
if (over) process.exitCode = 1;
