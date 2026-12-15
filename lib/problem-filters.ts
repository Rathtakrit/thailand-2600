import { CATS, REGIONS } from "./content.ts";

type SearchParams = Record<string, string | string[] | undefined>;
const first = (value: SearchParams[string]) => Array.isArray(value) ? value[0] : value;

export function problemFilters(params: SearchParams) {
  const requested = [params.region].flat();
  const regions = REGIONS.map(([key]) => key).filter((key) => requested.includes(key));
  const cat = CATS.find(([key]) => key === first(params.cat))?.[0] ?? "";
  const sort = first(params.sort);
  return { regions, cat, sort: sort === "seen" || sort === "sol" ? sort : "new" };
}

export type ProblemFilters = ReturnType<typeof problemFilters>;

export function problemsHref({ regions, cat, sort }: ProblemFilters) {
  const query = new URLSearchParams();
  for (const key of regions) query.append("region", key);
  if (cat) query.set("cat", cat);
  if (sort !== "new") query.set("sort", sort);
  return query.size ? `/problems?${query}` : "/problems";
}

export function toggleRegion(regions: string[], key: string) {
  if (!key) return [];
  return regions.includes(key) ? regions.filter((region) => region !== key) : [...regions, key];
}
