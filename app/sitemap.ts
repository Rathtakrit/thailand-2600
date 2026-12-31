import type { MetadataRoute } from "next";
import { listProblemDates } from "@/lib/queries";
import { SITE_URL } from "@/lib/site";

// Built on request: the build has no database.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const problems = await listProblemDates();
  return [
    ...["", "/problems", "/visuals", "/about"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...problems.map((p) => ({ url: `${SITE_URL}/p/${p.id}`, lastModified: p.createdAt })),
  ];
}
