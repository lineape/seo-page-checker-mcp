/**
 * WHAT THIS FILE IS
 * -----------------
 * Tests for the head snapshot (lib/headSnapshot.ts). Each test feeds a small
 * pretend page of HTML and checks the snapshot that comes out — no network
 * involved.
 */
import { describe, expect, it } from "vitest";
import { buildHeadSnapshot, type InspectPageSnapshot } from "./headSnapshot";
import { createNodeDom } from "./nodeDom";

const dom = createNodeDom();

function snapshot(
  html: string,
  url = "https://example.com/",
): InspectPageSnapshot {
  return buildHeadSnapshot(dom.parse(html, "text/html"), url);
}

describe("buildHeadSnapshot", () => {
  it("reports empty strings and zero counts when nothing is present", () => {
    expect(
      snapshot("<!doctype html><html><head></head><body></body></html>"),
    ).toEqual({
      url: "https://example.com/",
      title: "",
      metaDescription: "",
      canonical: "",
      ogTags: [],
      robotsMeta: "",
      headingOutline: {
        h1: 0,
        h2: 0,
        h3: 0,
        h4: 0,
        h5: 0,
        h6: 0,
        headings: [],
      },
      imageAltCoverage: {
        total: 0,
        imagesMissingAlt: 0,
        missingAltSources: [],
      },
    });
  });

  it("passes the final URL through untouched", () => {
    expect(snapshot("<html></html>", "https://final.example.com/a").url).toBe(
      "https://final.example.com/a",
    );
  });

  it("reads title, meta description, canonical, and robots, collapsing whitespace", () => {
    const html = `<!doctype html>
<html>
  <head>
    <title>  Acme   Widgets  </title>
    <meta name="description" content="  Buy widgets online from Acme.  ">
    <link rel="canonical" href="  https://www.example.com/widgets  ">
    <meta name="robots" content="  index, follow  ">
  </head>
  <body></body>
</html>`;
    const result = snapshot(html);

    expect(result.title).toBe("Acme Widgets");
    expect(result.metaDescription).toBe("Buy widgets online from Acme.");
    expect(result.canonical).toBe("https://www.example.com/widgets");
    expect(result.robotsMeta).toBe("index, follow");
  });

  it("collects og:-prefixed meta properties and excludes non-og metas", () => {
    const html = `<!doctype html>
<html>
  <head>
    <meta property="og:title" content="Acme Widgets">
    <meta property="og:image" content="https://example.com/og.png">
    <meta property="twitter:card" content="summary">
    <meta name="description" content="Not an og tag">
  </head>
  <body></body>
</html>`;
    expect(snapshot(html).ogTags).toEqual([
      { property: "og:title", content: "Acme Widgets" },
      { property: "og:image", content: "https://example.com/og.png" },
    ]);
  });

  it("counts multiple h1/h2 headings and lists their text in page order", () => {
    const html = `<!doctype html>
<html>
  <body>
    <h1>Intro</h1>
    <h2>Part one</h2>
    <h2>Part two</h2>
    <h3>Detail</h3>
    <h1></h1>
    <h6>Footer note</h6>
  </body>
</html>`;
    expect(snapshot(html).headingOutline).toEqual({
      h1: 2,
      h2: 2,
      h3: 1,
      h4: 0,
      h5: 0,
      h6: 1,
      headings: ["Intro", "Part one", "Part two", "Detail", "Footer note"],
    });
  });

  it("flags images missing alt, skipping alt-bearing ones including empty-alt", () => {
    const html = `<!doctype html>
<html>
  <body>
    <img src="/images/a.png" alt="Red widget">
    <img src="/images/b.png">
    <img>
    <img src="/images/c.png" alt="">
  </body>
</html>`;
    expect(snapshot(html).imageAltCoverage).toEqual({
      total: 4,
      imagesMissingAlt: 2,
      missingAltSources: ["/images/b.png", ""],
    });
  });
});
