/**
 * WHAT THIS FILE IS
 * -----------------
 * Tests for the head helpers (lib/head.ts). Each test feeds a small pretend
 * page of HTML and checks what the helper reads from it — no network.
 * Most behavior is already covered through the head snapshot tests, so this
 * file only pins the one thing they do not show: the fixed list of meta names.
 */
import { describe, expect, it } from "vitest";
import { metaContentOf } from "./head";
import { createNodeDom } from "./nodeDom";

const dom = createNodeDom();

/** Parse HTML and hand the helper its document, the way the tools do. */
const docOf = (html: string): Document => dom.parse(html, "text/html");

describe("metaContentOf", () => {
  it("reads the content of each known meta name, trimmed", () => {
    expect(
      metaContentOf(
        docOf(`<meta name="description" content="  Buy widgets.  ">`),
        "description",
      ),
    ).toBe("Buy widgets.");
    expect(
      metaContentOf(
        docOf(`<meta name="robots" content=" index, follow ">`),
        "robots",
      ),
    ).toBe("index, follow");
  });

  it("returns an empty string when the meta tag is absent", () => {
    expect(
      metaContentOf(docOf("<html><head></head><body></body></html>"), "robots"),
    ).toBe("");
  });

  it("refuses any other name at compile time", () => {
    // This call must not compile, so we promise TypeScript the error below is
    // expected. If someone widens the name back to any string, the promise
    // breaks and `npm run typecheck` fails here — the fixed list is guarded.
    // @ts-expect-error "anything" is not a known meta name
    metaContentOf(docOf("<html></html>"), "anything");
  });
});
