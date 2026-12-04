import type { NextConfig } from "next";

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
  // The embedded local database and the Postgres driver must run as plain Node modules.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
};

export default nextConfig;
