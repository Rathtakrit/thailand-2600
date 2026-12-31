import test from "node:test";
import assert from "node:assert/strict";
import { toLang } from "../lib/domain.ts";

test("visitors get Thai unless they picked English", () => {
  assert.equal(toLang(undefined), "th");
  assert.equal(toLang("th"), "th");
  assert.equal(toLang("en"), "en");
  assert.equal(toLang("xx"), "th");
});
