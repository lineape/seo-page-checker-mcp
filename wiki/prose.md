---
wiki-standard: v1
name: prose
description: "What counts as a page's writing: <p>, <li>, <blockquote> — and what deliberately doesn't"
type: topic
sources:
  - url: file:lib/prose.ts
    retrieved: 2026-08-01
  - url: file:lib/prose.test.ts
    retrieved: 2026-08-01
  - url: file:CONTEXT.md
    retrieved: 2026-08-01
  - url: file:README.md
    retrieved: 2026-08-01
---

# Prose: what counts as a page's writing

> Before anything can be graded for readability, the code has to decide what "the page's writing" is. This repo's answer: `<p>` paragraphs, `<li>` list items, and `<blockquote>` quotes — everything else is deliberately left out.

## What "prose" means here

The repo's shared vocabulary (CONTEXT.md) fixes the definition: "Prose — the actual writing of a page: `<p>` paragraphs, `<li>` list items, `<blockquote>` quotes." The collecting code, lib/prose.ts, says the same thing in its header: "'Prose' means the visible writing of the page: `<p>` paragraphs, `<li>` list items, and `<blockquote>` quotes."

Three kinds of container, and that's all:

- `<p>` — a paragraph
- `<li>` — an item in a list
- `<blockquote>` — a quotation

These are the units a reader actually reads as sentences and paragraphs. So they are the only things the readability checks grade.

## What is deliberately not prose — and why

The other side of the definition matters as much. The header goes on: "Headings, captions, table cells, code and other bits are NOT prose — a reader does not read them as paragraphs, and grading them as paragraphs would give a nonsense readability score."

The code makes this literal. These subtrees are skipped whole, nested prose included:

```ts
const NON_PROSE_SUBTREES = new Set([
  "pre",
  "code",
  "figcaption",
  "table",
  "script",
  "style",
]);
```

The reasoning is consistent. A caption, a line of code, or a table cell is not a sentence a reader reads. CONTEXT.md says the same thing more strongly: "A readability score that graded menus would be nonsense, so they are excluded."

## How the code decides

The entry point is `proseBlocksOf(document)`. The caller already turned the page's HTML into the document tree. This function only walks the whole body, collecting prose blocks in page order. An empty or prose-free page gives an empty list.

Two rules shape the walk:

1. **The nearest prose container wins.** A `<p>` nested inside a `<blockquote>` reports itself as `blockquote`, not `p`. The code comment explains why: "so quote prose is never graded as a body paragraph." A writer wouldn't rewrite a quotation as their own paragraph. So the tool doesn't either.

2. **A double `<br>` means a new paragraph.** Some pages fake paragraph breaks with two line-break tags in a row. The tool respects what a reader sees: "Two or more `<br>` tags in a row ('double <br>') separate paragraphs — a reader sees separate paragraphs there, so we report separate paragraphs. A single `<br>` is only a line wrap and contributes only a space."

The tests in lib/prose.test.ts show these rules in action. A test named "splits one `<p>` into visual paragraphs at a double-`<br>` run" feeds the tool `<p>First visual.<br><br>Second visual.</p>`. It expects two blocks back. Another test named "gives a `<p>` inside a `<blockquote>` the quote's source, not its own" checks the container rule.

## The honest limitation: it reads the whole page

This definition of prose is about *what kinds of tags* count — not about finding the article and ignoring the rest. The walk starts at the whole body. So any paragraph, list item, or quote anywhere on the page counts, in the main article or a footer. The README says it plainly: "The analysis walks everything the page contains — menus and footers included — not just the main article. A fancier version would find just the article; this one keeps it simple on purpose." A very long sentence in the site navigation will show up in the findings. That is a feature of this deliberately simple version, and worth knowing when you read a report.

## Sources

- This repo's `lib/prose.ts` (retrieved 2026-08-01)
- This repo's `lib/prose.test.ts` (retrieved 2026-08-01)
- This repo's `CONTEXT.md` (retrieved 2026-08-01)
- This repo's `README.md` (retrieved 2026-08-01)

## Related

- [[readability-pipeline]] — how prose blocks become the readability findings
- [[readability-and-seo]] — why sentence length and paragraph size matter
- [[html-and-dom]] — the page structure the walk reads

## Summary

"Prose" in this repo means exactly three things: `<p>` paragraphs, `<li>` list items, and `<blockquote>` quotes. Everything a reader doesn't read as a paragraph is excluded — headings, captions, tables, code, menus, footers. Grading them would give a nonsense readability score. The collector walks the body, honors a nested container's source, and treats a double `<br>` as a visual paragraph break. Its one honest limitation is that it grades prose everywhere on the page, menus and footers included.
