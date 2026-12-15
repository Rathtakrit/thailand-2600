import assert from "node:assert/strict";
import test from "node:test";
import { problemFilters, problemsHref, toggleRegion } from "../lib/problem-filters.ts";

test("home links can add another region and drop the original", () => {
  const { regions } = problemFilters({ region: "north" });
  const both = toggleRegion(regions, "isan");
  assert.deepEqual(both, ["north", "isan"]);
  assert.deepEqual(toggleRegion(both, "north"), ["isan"]);
  assert.deepEqual(toggleRegion(regions, "north"), []);
});

test("Nationwide is a region, All clears only the regions", () => {
  const filters = problemFilters({ region: ["all", "south"], cat: "env", sort: "sol" });
  assert.equal(problemsHref(filters), "/problems?region=all&region=south&cat=env&sort=sol");
  assert.equal(problemsHref({ ...filters, regions: toggleRegion(filters.regions, "") }), "/problems?cat=env&sort=sol");
});

test("reordered, repeated or unknown regions have one canonical filter", () => {
  const filters = problemFilters({ region: ["isan", "north", "isan", "unknown"] });
  assert.equal(problemsHref(filters), "/problems?region=north&region=isan");
  assert.equal(problemsHref(problemFilters({ region: "invalid", cat: "invalid", sort: "invalid" })), "/problems");
});
