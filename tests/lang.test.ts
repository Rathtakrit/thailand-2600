import test from "node:test";
import assert from "node:assert/strict";
import { isForeign, textLang, toLang } from "../lib/domain.ts";

test("visitors get Thai unless they picked English", () => {
  assert.equal(toLang(undefined), "th");
  assert.equal(toLang("th"), "th");
  assert.equal(toLang("en"), "en");
  assert.equal(toLang("xx"), "th");
});

test("a post's language is the one it is mostly written in", () => {
  assert.equal(textLang("Rice costs ฿40 a kilo"), "en");
  assert.equal(textLang("Trains to กรุงเทพ should run all night"), "en");
  assert.equal(textLang("ใช้ LINE และ AI ช่วยเตือนน้ำท่วม"), "th");
  assert.equal(isForeign("Rice costs ฿40 a kilo", "en"), false);
});
