/**
 * WHAT THIS FILE IS
 * -----------------
 * The end-to-end test: feed one page of HTML into analyzePage and check that
 * BOTH tools answer correctly from it. This is the test that proves the whole
 * pipeline works — no network, only a pretend page.
 */
import { describe, expect, it } from "vitest";
import {
  analyzePage,
  inspectAnswer,
  parsePage,
  readabilityAnswer,
} from "./analyze";
import type { AuditDom } from "./dom";
import { createNodeDom } from "./nodeDom";

const realDom = createNodeDom();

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
    const result = analyzePage(HTML, "https://widgets.example.com/", realDom);

    expect(result.head.title).toBe("Widgets Ltd");
    expect(result.head.metaDescription).toBe("The finest widgets online.");
    expect(result.head.headingOutline.h1).toBe(1);
    expect(result.head.imageAltCoverage).toEqual({
      total: 1,
      imagesMissingAlt: 0,
      missingAltSources: [],
    });

    expect(result.readability.url).toBe("https://widgets.example.com/");
    expect(result.readability.paragraphsScanned).toBe(2);
    expect(result.readability.findings).toEqual([
      expect.objectContaining({
        finder: "sentence_length",
        paragraphIndex: 0,
        sentenceIndex: 0,
      }),
    ]);
  });
  it("answers a page with no prose as zero scanned and empty findings", () => {
    // A page with only a heading has no prose blocks. The readability answer
    // must say zero were scanned, so it is never confused with a clean report.
    const result = analyzePage(
      "<html><head><title>Blank</title></head><body><h1>Only a heading</h1></body></html>",
      "https://widgets.example.com/",
      realDom,
    );

    expect(result.readability.url).toBe("https://widgets.example.com/");
    expect(result.readability.paragraphsScanned).toBe(0);
    expect(result.readability.findings).toEqual([]);
  });
});

describe("the page's HTML is parsed exactly once", () => {
  /**
   * A pretend DOM adapter that counts every parse call. It hands out a real
   * document, so the answers stay correct — only the count is tracked.
   */
  function countingDom(): { dom: AuditDom; calls: () => number } {
    let calls = 0;
    const counting: AuditDom = {
      parse: (markup, type) => {
        calls += 1;
        return realDom.parse(markup, type);
      },
    };
    return { dom: counting, calls: () => calls };
  }

  it("analyzePage parses once and still answers both tools", () => {
    const { dom, calls } = countingDom();
    const result = analyzePage(HTML, "https://widgets.example.com/", dom);
    expect(calls()).toBe(1);
    expect(result.head.title).toBe("Widgets Ltd");
    expect(result.readability.findings).toHaveLength(1);
  });

  it("inspectAnswer reads the one parsed document and parses nothing extra", () => {
    const { dom, calls } = countingDom();
    const document = parsePage(HTML, dom);
    const answer = inspectAnswer(document, "https://widgets.example.com/");
    expect(calls()).toBe(1);
    expect(answer.title).toBe("Widgets Ltd");
  });

  it("readabilityAnswer reads the one parsed document and parses nothing extra", () => {
    const { dom, calls } = countingDom();
    const document = parsePage(HTML, dom);
    const answer = readabilityAnswer(document, "https://widgets.example.com/");
    expect(calls()).toBe(1);
    expect(answer.findings).toHaveLength(1);
  });
});
