import type { NextConfig } from "next";

const isCloudflareBuild = process.env.NEXT_PRIVATE_STANDALONE === "true";

const nextConfig: NextConfig = {
  // Bookmarked filters used to live on Home.
  async redirects() {
    return ["region", "cat", "sort"].map((key) => ({
      source: "/",
      has: [{ type: "query" as const, key }],
      destination: "/problems",
      permanent: false,
    }));
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Exclude the embedded local database (and its 20 MB package) from standalone/Cloudflare Worker bundles.
  serverExternalPackages: isCloudflareBuild ? ["pg"] : ["@electric-sql/pglite", "pg"],
  ...(isCloudflareBuild
    ? {
        turbopack: {
          resolveAlias: {
            "@/lib/db/local": "./lib/db/local-stub.ts",
          },
        },
      }
    : {}),
};

export default nextConfig;
