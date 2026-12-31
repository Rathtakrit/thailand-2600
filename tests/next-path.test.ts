import test from "node:test";
import assert from "node:assert/strict";
import { safeNext } from "../lib/next-path.ts";

test("safeNext keeps paths on this site", () => {
  for (const path of ["/", "/new", "/p/abc?sort=new"]) assert.equal(safeNext(path), path);
});

test("safeNext refuses anything a browser would read as another site", () => {
  for (const path of ["https://evil.example", "//evil.example", "/\\evil.example", "/.//evil.example", "/a/..//evil.example", "/%2e//evil.example"]) {
    assert.equal(safeNext(path), "/", path);
  }
});
