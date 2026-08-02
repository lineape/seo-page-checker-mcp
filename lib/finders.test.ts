/**
 * WHAT THIS FILE IS
 * -----------------
 * Tests for the readability finders (lib/finders.ts). Each test builds a tiny
 * page, runs the finders over it, and checks what gets flagged. This is how we
 * know the checks really work — the same way a human would sanity-check them.
 */
import { describe, expect, it } from "vitest";
import { proseBlocksOf } from "./prose";
import { createNodeDom } from "./nodeDom";
import { FINDER_DEFAULTS, resolveFinderConfig, runFinders } from "./finders";

const dom = createNodeDom();
const blocksOf = (html: string) => proseBlocksOf(dom.parse(html, "text/html"));

const SHORT = "Short one.";
// 6 sentences of 4 words each — over the default 5-per-paragraph limit but
// under the default 20-word sentence limit.
const SIX_SENTENCES = Array(6).fill("Just four words here.").join(" ");
const LONG_SENTENCE =
  "This single sentence rambles on and on across far more than twenty words " +
  "so the sentence length finder has no choice but to flag it.";

describe("runFinders", () => {
  it("flags long sentences wherever prose lives: p, li, blockquote", () => {
    const findings = runFinders(
      blocksOf(
        `<p>${LONG_SENTENCE}</p><ul><li>${LONG_SENTENCE}</li></ul><blockquote>${LONG_SENTENCE}</blockquote>`,
      ),
    );
    expect(findings).toHaveLength(3);
    for (const [i, f] of findings.entries()) {
      expect(f.finder).toBe("sentence_length");
      expect(f.paragraphIndex).toBe(i);
      expect(f.sentenceIndex).toBe(0);
      expect(f.text).toBe(LONG_SENTENCE);
      expect(f.measured).toBeGreaterThan(20);
      expect(f.limit).toBe(20);
    }
  });

  it("locates the offending sentence within its paragraph", () => {
    const findings = runFinders(
      blocksOf(`<p>${SHORT}</p><p>${SHORT} ${LONG_SENTENCE}</p>`),
    );
    expect(findings).toEqual([
      expect.objectContaining({ paragraphIndex: 1, sentenceIndex: 1 }),
    ]);
  });

  it("flags over-long paragraphs only for body <p> blocks", () => {
    const findings = runFinders(
      blocksOf(
        `<p>${SIX_SENTENCES}</p><ul><li>${SIX_SENTENCES}</li></ul><blockquote>${SIX_SENTENCES}</blockquote>`,
      ),
    );
    expect(findings).toEqual([
      expect.objectContaining({
        finder: "sentences_per_paragraph",
        paragraphIndex: 0,
        sentenceIndex: null,
        measured: 6,
        limit: 5,
      }),
    ]);
  });

  it("carries an excerpt, not the whole long text, on paragraph findings", () => {
    const longFirst = `This opening sentence of the offending paragraph is itself well over one hundred characters long so it must be truncated. ${"More. ".repeat(9)}Done.`;
    const [finding] = runFinders(blocksOf(`<p>${longFirst}</p>`));
    expect(finding?.finder).toBe("sentences_per_paragraph");
    expect(finding?.text.length).toBeLessThanOrEqual(100);
    expect(finding?.text.endsWith("…")).toBe(true);
  });

  it("does not flag very long text that a double-<br> renders as short paragraphs", () => {
    const half = Array(3).fill("Just four words here.").join(" ");
    const brSplit = `<p>${half}<br><br>${half}</p>`;
    const unbroken = `<p>${half} ${half}</p>`;
    expect(runFinders(blocksOf(brSplit))).toEqual([]);
    expect(runFinders(blocksOf(unbroken))).toEqual([
      expect.objectContaining({ finder: "sentences_per_paragraph" }),
    ]);
  });

  it("responds to configured limits", () => {
    const blocks = blocksOf(`<p>${SHORT} ${SHORT}</p>`);
    expect(runFinders(blocks)).toEqual([]);
    expect(
      runFinders(blocks, { sentence_length: { maxWords: 1 } }),
    ).toHaveLength(2);
    expect(
      runFinders(blocks, { sentences_per_paragraph: { maxSentences: 1 } }),
    ).toEqual([expect.objectContaining({ measured: 2, limit: 1 })]);
  });

  it("returns findings in reading order, paragraph finding after its sentences", () => {
    const findings = runFinders(
      blocksOf(
        `<p>${LONG_SENTENCE} ${SIX_SENTENCES}</p><p>${LONG_SENTENCE}</p>`,
      ),
    );
    expect(findings.map((f) => [f.finder, f.paragraphIndex])).toEqual([
      ["sentence_length", 0],
      ["sentences_per_paragraph", 0],
      ["sentence_length", 1],
    ]);
  });
});

describe("resolveFinderConfig", () => {
  it("returns defaults for missing input", () => {
    expect(resolveFinderConfig()).toEqual(FINDER_DEFAULTS);
    expect(resolveFinderConfig({})).toEqual(FINDER_DEFAULTS);
  });

  it("merges a partial config over defaults", () => {
    expect(resolveFinderConfig({ sentence_length: { maxWords: 25 } })).toEqual({
      sentence_length: { maxWords: 25 },
      sentences_per_paragraph: { maxSentences: 5 },
    });
  });

  it("clamps thresholds to positive integers and defaults nonsense input", () => {
    expect(
      resolveFinderConfig({
        sentence_length: { maxWords: 4.7 },
        sentences_per_paragraph: { maxSentences: -2 },
      }),
    ).toEqual({
      sentence_length: { maxWords: 4 },
      sentences_per_paragraph: { maxSentences: 1 },
    });
    expect(resolveFinderConfig({ sentence_length: { maxWords: NaN } })).toEqual(
      FINDER_DEFAULTS,
    );
  });
});
