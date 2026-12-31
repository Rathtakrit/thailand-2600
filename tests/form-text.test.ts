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
