import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production"; // fast refresh evaluates code in development; production never does
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  // scripts and styles are Next's own (inline hashes vary per build, so 'unsafe-inline' stays for now); card checkout opens on Stripe's page, so only its JS and frames are allowed
  { key: "Content-Security-Policy", value: `default-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: blob:; font-src 'self' data:; script-src 'self' 'unsafe-inline' ${dev ? "'unsafe-eval' " : ""}https://js.stripe.com; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.stripe.com; frame-src https://js.stripe.com https://checkout.stripe.com; object-src 'none'` },
];

const nextConfig: NextConfig = {
  devIndicators: false,
  // a tab left open across a deploy runs the old build; with an id per deploy Next sees the mismatch and loads the page afresh instead of
  // failing on the new server ("This page did not load" right after a deploy, Rohit 2026-10-17). Render sets RENDER_GIT_COMMIT at build.
  deploymentId: process.env.RENDER_GIT_COMMIT || undefined,
  agentRules: false,
  outputFileTracingIncludes: { "/*": ["./db/migrations/**/*.sql"] },
  serverExternalPackages: ["postgres", "pino"],
  // uploads travel as server-action form data; the default 1 MB cap crashed every document over it before the act's own 10 MB refusal (QA row 23)
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
