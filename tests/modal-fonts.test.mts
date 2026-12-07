import assert from "node:assert/strict";
import test from "node:test";

import { absoluteUrls } from "../modal/util/fonts.ts";

const base = "https://sb.example/.client/main.css";

test("a relative font URL is resolved against its stylesheet", () => {
    assert.equal(
        absoluteUrls('@font-face { font-family: Inter; src: url("InterVariable.woff2") format("woff2"); }', base),
        '@font-face { font-family: Inter; src: url("https://sb.example/.client/InterVariable.woff2") format("woff2"); }',
    );
});

test("unquoted, single-quoted and absolute URLs are all made absolute", () => {
    assert.equal(
        absoluteUrls("src: url(a.woff2), url('b.woff2'), url(\"https://cdn.example/c.woff2\")", base),
        'src: url("https://sb.example/.client/a.woff2"), url("https://sb.example/.client/b.woff2"), url("https://cdn.example/c.woff2")',
    );
});

test("a space font under .fs keeps its path", () => {
    assert.equal(
        absoluteUrls('src:url("https://sb.example/.fs/Library/Fonts/My%20Font.woff2")', "https://sb.example/"),
        'src:url("https://sb.example/.fs/Library/Fonts/My%20Font.woff2")',
    );
});

test("CSS without URLs is unchanged", () => {
    assert.equal(absoluteUrls("html{--ui-font:Inter, system-ui, sans-serif}", base), "html{--ui-font:Inter, system-ui, sans-serif}");
});
