import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_REGEX_TERM_LENGTH, MAX_REGEX_TERMS, stringsToRegex } from "../worker/util/regex.ts";

test("thousands of matched terms give a bounded regular expression that still matches", () => {
    const terms = Array.from({ length: 20000 }, (_, i) => `dasdas${i}`);
    const reg = stringsToRegex(terms);
    assert.ok(reg.source.length < MAX_REGEX_TERMS * 80, "the expression stays small: " + reg.source.length);
    assert.equal(reg.exec("a dasdas7 b")?.[0], "dasdas7");
});

test("duplicates and empty strings are dropped and regex characters escaped", () => {
    const reg = stringsToRegex(["a.b", "a.b", ""]);
    assert.equal(reg.source.split("|").length, 2);
    assert.equal("axb".match(reg), null);
    assert.equal("a.b".match(reg)?.[0], "a.b");
});

test("no terms match nothing", () => {
    assert.equal("anything".match(stringsToRegex([])), null);
});

test("a junk token of 60,000 characters, which Firefox cannot compile into a regular expression, is left out", () => {
    const reg = stringsToRegex(["dasdas" + "x".repeat(60000), "dasdas", "x".repeat(MAX_REGEX_TERM_LENGTH + 1)]);
    assert.ok(reg.source.length < 200, "the long tokens are not in the expression: " + reg.source.length);
    assert.equal(reg.exec("see dasdas here")?.[0], "dasdas");
});
