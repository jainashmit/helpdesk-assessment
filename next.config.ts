import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Authentication and the home page read per-request cookies and database data.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
