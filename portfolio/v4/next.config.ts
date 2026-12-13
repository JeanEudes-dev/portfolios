import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/portfolios",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: path.resolve(".") },
};

export default nextConfig;
