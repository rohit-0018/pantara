import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: { optimizePackageImports: ["motion"] },
  /* ⛔ ROUND 21 · D1 · PGlite IS WASM AND MUST NOT BE BUNDLED. `BACKEND.md` §②
     rules it a devDependency that never ships, "loaded behind a dynamic import
     so production never resolves it" — this line is the other half of that:
     the bundler leaves it alone and Node requires it at runtime. */
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
