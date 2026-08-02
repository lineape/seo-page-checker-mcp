/**
 * WHAT THIS FILE IS
 * -----------------
 * The repo checking its own lesson. This test runs the same readability
 * finders that power the check_readability tool over this repo's own teaching
 * text (the wiki and the README). If a sentence is too long or a paragraph
 * has too many sentences, the test fails and tells you exactly where.
 *
 * Why: this repo teaches readability. Its own words should follow its own
 * rules. You can run it any time with:
 *
 *   npm run docs:check
 *
 * If a finding appears, either shorten the sentence/paragraph, or — if the
 * long text is a verbatim quote that must stay exact — add it to the
 * ALLOWED_LONG_SENTENCES list below, with a note explaining why.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runFinders, type Finding } from "../lib/finders";
import type { ProseBlock } from "../lib/prose";

/**
 * Verbatim strings that must stay exact but are NOT wrapped in quote marks —
 * for example a tool description written inline as prose.
 *
 * There are two protection rules, and they cover different cases:
 *   1. Quoted text is never judged. The audit removes everything inside
 *      quotation marks before scoring (see stripQuotes). This is the rule
 *      that protects every citation in the wiki.
 *   2. This list is the second net. It protects specific verbatim strings
 *      that appear WITHOUT quote marks (so rule 1 does not see them), and it
 *      also catches the edge case where an unbalanced quote mark defeats the
 *      stripping in rule 1.
 *
 * So: rule 1 protects all quoted text automatically; this list is only for
 * un-quoted verbatim strings. If a finding points at a verbatim string that
 * must stay exact and it is not in quotes, add it here with a note. Any other
 * finding means the sentence should be shortened.
 */
const ALLOWED_LONG_SENTENCES: string[] = [
  // The inspect_page tool description, verbatim. A wiki page writes it
  // inline without quotes, so rule 1 does not cover it.
  "Fetch a public web page and return its on-page SEO foundation as a structured snapshot: the Title, meta description, canonical, Open Graph tags, robots meta, heading outline (H1-H6), and image-alt coverage.",
];

/** The teaching text this audit reads. */
const DOC_FILES = [
  "README.md",
  "CONTEXT.md",
  "AGENTS.md",
  "docs/standards.md",
  "docs/managing-agents.md",
  ...readdirSync("wiki")
    .filter((f) => f.endsWith(".md"))
    .map((f) => join("wiki", f)),
];

/** Remove the YAML frontmatter block: it is metadata, not prose. */
function withoutFrontmatter(markdown: string): string {
  return markdown.replace(/^---\n[\s\S]*?\n---\n?/, "");
}

/** Remove fenced code blocks from a markdown file. */
function withoutCodeBlocks(markdown: string): string {
  return markdown.replace(/```[\s\S]*?```/g, " ");
}

/** Remove quoted text (verbatim quotes must stay exact, so they are not judged). */
function stripQuotes(text: string): string {
  return text.replace(/["“][^"”]+["”]/g, " ");
}

/** Strip markdown syntax from one paragraph, leaving plain text. */
function plainText(paragraph: string): string {
  return paragraph
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`|~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Turn one markdown file into prose blocks, the way the tool sees a page.
 * Only actual prose is read: plain paragraphs and blockquote lines. Headings,
 * bullet lists, tables, code, and horizontal rules are not prose, so they are
 * skipped.
 */
function proseBlocksOfFile(markdown: string): ProseBlock[] {
  return withoutCodeBlocks(withoutFrontmatter(markdown))
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .split("\n")
        .filter(
          (line) =>
            !/^\s*#/.test(line) &&
            !/^\s*[-*+]\s/.test(line) &&
            !/^\s*\|/.test(line) &&
            !/^\s*[-=]{3,}\s*$/.test(line),
        )
        .map((line) => line.replace(/^\s*>\s?/, ""))
        .join(" "),
    )
    .map(stripQuotes)
    .map(plainText)
    .filter((text) => text.split(/\s+/).length >= 4)
    .map((text) => ({ source: "p" as const, text, brSplit: false }));
}

describe("the docs follow the tool's own readability rules", () => {
  for (const file of DOC_FILES) {
    it(`${file} has no over-long sentences or paragraphs`, () => {
      const markdown = readFileSync(file, "utf8");
      const findings: Finding[] = runFinders(proseBlocksOfFile(markdown)).filter(
        (finding) =>
          finding.finder !== "sentence_length" ||
          !ALLOWED_LONG_SENTENCES.includes(finding.text),
      );
      expect(findings, describeFindings(file, findings)).toEqual([]);
    });
  }
});

/** Turn findings into a readable list for the test failure message. */
function describeFindings(file: string, findings: Finding[]): string {
  if (findings.length === 0) return "";
  const lines = findings.map((f) => {
    if (f.finder === "sentence_length") {
      return `  - paragraph ${f.paragraphIndex + 1}: sentence ${(f.sentenceIndex ?? 0) + 1} has ${f.measured} words (limit ${f.limit})\n    "${f.text.slice(0, 160)}"`;
    }
    return `  - paragraph ${f.paragraphIndex + 1}: ${f.measured} sentences (limit ${f.limit})\n    "${f.text.slice(0, 160)}"`;
  });
  return `${file}: ${findings.length} readability finding(s). Shorten the text, or add a verbatim quote to ALLOWED_LONG_SENTENCES in scripts/docs-audit.test.ts.\n${lines.join("\n")}`;
}
