import type { NextConfig } from "next";

const isCloudflareBuild = process.env.NEXT_PRIVATE_STANDALONE === "true";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Bookmarked filters used to live on Home.
  async redirects() {
    return ["region", "cat", "sort"].map((key) => ({
      source: "/",
      has: [{ type: "query" as const, key }],
      destination: "/problems",
      permanent: false,
    }));
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/samples/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
      {
        source: "/:asset(logo|thailand-2600|tab-icon).svg",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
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
