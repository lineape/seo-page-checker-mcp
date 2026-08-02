/**
 * WHAT THIS FILE IS
 * -----------------
 * The end-to-end test: feed one page of HTML into analyzePage and check that
 * BOTH tools answer correctly from it. This is the test that proves the whole
 * pipeline works — no network, only a pretend page.
 */
import { describe, expect, it } from "vitest";
import { analyzePage } from "./analyze";
import { createNodeDom } from "./nodeDom";

const dom = createNodeDom();

const HTML = `<!doctype html>
<html>
  <head>
    <title>Widgets Ltd</title>
    <meta name="description" content="The finest widgets online.">
  </head>
  <body>
    <h1>Our widgets</h1>
    <p>Widgets are great and this sentence is honestly far too long for its
       own good and keeps going well beyond twenty words so the finder has no
       choice but to flag it.</p>
    <p>Buy now.</p>
    <img src="/logo.png" alt="Widgets Ltd logo">
  </body>
</html>`;

describe("analyzePage", () => {
  it("answers both tools from one page", () => {
    const result = analyzePage(HTML, "https://widgets.example.com/", dom);

    expect(result.head.title).toBe("Widgets Ltd");
    expect(result.head.metaDescription).toBe("The finest widgets online.");
    expect(result.head.headingOutline.h1).toBe(1);
    expect(result.head.imageAltCoverage).toEqual({
      total: 1,
      imagesMissingAlt: 0,
      missingAltSources: [],
    });

    expect(result.readability.url).toBe("https://widgets.example.com/");
    expect(result.readability.findings).toEqual([
      expect.objectContaining({
        finder: "sentence_length",
        paragraphIndex: 0,
        sentenceIndex: 0,
      }),
    ]);
  });
});
