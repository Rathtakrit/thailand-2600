import test from "node:test";
import assert from "node:assert/strict";
import { formText } from "../lib/form-text.ts";

const form = (value: string) => {
  const data = new FormData();
  data.set("body", value);
  return data;
};

test("a full-length text with line breaks keeps its ending", () => {
  const typed = "line\n".repeat(20) + "END";
  assert.equal(formText(form(typed.replaceAll("\n", "\r\n")), "body", typed.length), typed);
});

test("text is trimmed, cut to the limit, and empty when missing", () => {
  assert.equal(formText(form("  hello  "), "body", 3), "hel");
  assert.equal(formText(form("x"), "title", 3), "");
});

test("hidden characters are removed, so blank text counts as empty", () => {
  assert.equal(formText(form("a\u0000b\u202Ec\u200Bd"), "body", 50), "abcd");
  assert.equal(formText(form("\u200B\u200D \u200D\u3164"), "body", 50), "");
  assert.equal(formText(form("one" + "\n \n".repeat(500) + "two"), "body", 50), "one\n\ntwo");
});

test("Thai vowels, tone marks and joined emoji survive", () => {
  const text = "น้ำท่วมทุกปี 👩‍🌾\n\nที่นี่";
  assert.equal(formText(form(text), "body", 100), text);
});
