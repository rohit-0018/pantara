import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(self)" }, // location and the microphone (Studio dictation) for our own pages only, never a frame: a device may say where it is on Sessions and devices (0052)
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  // the Content-Security-Policy is written per request by src/proxy.ts, with a nonce for scripts (25 I-2); the only paths the proxy skips
  // are Next's own built files under /_next/static and /_next/image and the card pictures under /card-bg (public/card-bg: images and
  // videos), which run nothing; an app address ending in .png gets the CSP (28 K-3)
];

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false, // no "X-Powered-By: Next.js" on every response (25 I-12)
  // a tab left open across a deploy runs the old build; with an id per deploy Next sees the mismatch and loads the page afresh instead of
  // failing on the new server ("This page did not load" right after a deploy, Rohit 2026-10-17). Render sets RENDER_GIT_COMMIT at build.
  deploymentId: process.env.RENDER_GIT_COMMIT || undefined,
  agentRules: false,
  // Render's build machine ran out of memory in Next's type check (2026-11-28, "JavaScript heap out of memory … Failed to type check"):
  // on Render the check is skipped here because scripts/deploy-render.sh runs the same full tsc first and refuses to deploy on any error
  typescript: { ignoreBuildErrors: process.env.RENDER === "true" },
  // the card photos (public/card-bg, 3840×3072) through the optimiser: AVIF where the browser takes it, quality 90 for the photos (75 stays
  // the default), each size kept a day rather than made again every view
  images: { minimumCacheTTL: 86400, formats: ["image/avif", "image/webp"], qualities: [75, 90] },
  outputFileTracingIncludes: { "/*": ["./db/migrations/**/*.sql", "./src/core/engine/site-runtime/**", "./src/core/engine/design-data/**"] },
  serverExternalPackages: ["postgres", "pino", "docx", "exceljs", "pptxgenjs"],
  // uploads travel as server-action form data. Both caps sit well above the act's own 10 MB refusal (core/files.ts MAX_FILE_BYTES), so a file
  // over it is refused in words: the server-action cap (default 1 MB, QA row 23) and the proxy's copy of the body (default 10 MB; with
  // src/proxy.ts in front, an 11 MB upload was cut short and failed as "Unexpected end of form", walkthrough B2)
  // Next has one action body cap for the whole app, with no per-action setting, so sign-in and join share the uploads' 25 MB (25 I-9). What
  // bounds them is that every text field's schema has a .max() and the act refuses before any work; the step beyond is uploads through a
  // route handler of their own with a streaming size check, and this cap back to 1 MB.
  // Render's build ran out of memory again (2026-12-16, #137: "Ran out of memory (used over 8GB) while building your code", the type check
  // already skipped there): Next starts a worker per CPU to collect page data and render pages, each loading the whole app. On Render it
  // takes two, sized to the memory that is free; CI and local builds keep the default.
  experimental: { serverActions: { bodySizeLimit: "25mb" }, proxyClientMaxBodySize: "25mb", ...(process.env.RENDER === "true" && { cpus: 2, memoryBasedWorkersCount: true }) },
  async redirects() {
    return [{ source: "/plans", destination: "/premium", permanent: false }]; // the sidebar calls /premium "Plans" (QA 2026-12-11)
  },
  async headers() {
    // a website preview is framed by the app's own work page (its CSP says frame-ancestors 'self'); the later entry wins for its path
    return [
      { source: "/(.*)", headers: securityHeaders },
      { source: "/studio/:id/ai/:workId/preview", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] },
      // the card pictures (public/card-bg) change only with a deploy: a day fresh, a week served while it refreshes, so scrolling back and
      // a second visit never wait on them (they went out as max-age=0, every view a round trip; a video was fetched again each time)
      { source: "/card-bg/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};

export default nextConfig;
