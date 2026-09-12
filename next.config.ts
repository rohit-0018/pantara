import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: false,
  experimental: { optimizePackageImports: ["motion"] },
};

export default nextConfig;
