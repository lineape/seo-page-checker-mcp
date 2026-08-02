/**
 * WHAT THIS FILE IS
 * -----------------
 * Tests for the prose collector (lib/prose.ts). Each test feeds in a small
 * piece of HTML and checks that exactly the right blocks come out. These
 * cases were chosen to explain how the collector behaves, not to exhaust it.
 */
import { describe, expect, it } from "vitest";
import { proseBlocksOf, type ProseBlock } from "./prose";
import { createNodeDom } from "./nodeDom";

const dom = createNodeDom();

/** Prose blocks, the way the rest of the code gets them. */
const blocksOf = (html: string): ProseBlock[] =>
  proseBlocksOf(dom.parse(html, "text/html"));

const SHORT = "Short one.";

describe("proseBlocksOf", () => {
  it("collects p, li, and blockquote in page order; excludes non-prose", () => {
    const html = `
      <h2>Heading prose never counts</h2>
      <p>${SHORT}</p>
      <ul><li>First item.</li><li>Second item.</li></ul>
      <blockquote>Quoted prose.</blockquote>
      <figure><img src="x.png" alt=""><figcaption>Caption prose never counts.</figcaption></figure>
      <table><tr><td>Cell prose never counts.</td></tr></table>
      <pre>code(); never; counts;</pre>
      <p>Closing thought.</p>`;
    expect(blocksOf(html)).toEqual([
      { source: "p", text: SHORT, brSplit: false },
      { source: "li", text: "First item.", brSplit: false },
      { source: "li", text: "Second item.", brSplit: false },
      { source: "blockquote", text: "Quoted prose.", brSplit: false },
      { source: "p", text: "Closing thought.", brSplit: false },
    ]);
  });

  it("splits one <p> into visual paragraphs at a double-<br> run", () => {
    const blocks = blocksOf(`<p>First visual.<br><br>Second visual.</p>`);
    expect(blocks).toEqual([
      { source: "p", text: "First visual.", brSplit: true },
      { source: "p", text: "Second visual.", brSplit: true },
    ]);
  });

  it("treats a single <br> as a line wrap, not a paragraph break", () => {
    expect(blocksOf(`<p>One line<br>same paragraph.</p>`)).toEqual([
      { source: "p", text: "One line same paragraph.", brSplit: false },
    ]);
    // Whitespace between the two <br>s doesn't break the run.
    expect(blocksOf(`<p>First.<br>\n  <br>Second.</p>`)).toHaveLength(2);
  });

  it("reads text nested in inline elements", () => {
    expect(
      blocksOf(`<p><strong>Bold start</strong> then <em>emphasis</em>.</p>`),
    ).toEqual([
      { source: "p", text: "Bold start then emphasis .", brSplit: false },
    ]);
  });

  it("gives a <p> inside a <blockquote> the quote's source, not its own", () => {
    const sixSentences = Array(6).fill("Just four words here.").join(" ");
    expect(blocksOf(`<blockquote><p>${sixSentences}</p></blockquote>`)).toEqual([
      { source: "blockquote", text: sixSentences, brSplit: false },
    ]);
  });

  it("keeps a nested block's text out of its container's own block", () => {
    expect(blocksOf(`<li>Intro text. <p>Nested paragraph.</p></li>`)).toEqual([
      { source: "li", text: "Intro text.", brSplit: false },
      { source: "li", text: "Nested paragraph.", brSplit: false },
    ]);
  });

  it("returns nothing for an empty or prose-free page", () => {
    expect(blocksOf("")).toEqual([]);
    expect(blocksOf("<h2>Only a heading</h2>")).toEqual([]);
  });
});
