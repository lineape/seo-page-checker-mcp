---
wiki-standard: v1
name: readability-pipeline
description: "lib/prose.ts → lib/segmentation.ts → lib/finders.ts: how a page's prose becomes readability findings."
type: topic
sources:
  - url: file:api/mcp.ts
    retrieved: 2026-08-02
  - url: file:lib/analyze.ts
    retrieved: 2026-08-02
  - url: file:lib/prose.ts
    retrieved: 2026-08-01
  - url: file:lib/segmentation.ts
    retrieved: 2026-08-01
  - url: file:lib/finders.ts
    retrieved: 2026-08-01
  - url: file:lib/finders.test.ts
    retrieved: 2026-08-01
---

# From prose to readability findings

> lib/prose.ts → lib/segmentation.ts → lib/finders.ts: how a page's prose becomes readability findings.

## The pipeline in three stages

`check_readability(url)` runs a page's prose through three files in a row, each with exactly one job. The end of `lib/analyze.ts` collects the prose once, then builds the answer from that same list:

```ts
const blocks = proseBlocksOf(document);
return {
  url: finalUrl,
  paragraphsScanned: blocks.length,
  findings: runFinders(blocks, config),
};
```

which reads as: *collect the prose, count the blocks, then run the finders over the same list*. The optional `config` carries the caller's own limits. Omit it to use the defaults. The three stages:

1. **Collect prose** — `lib/prose.ts` walks the page and returns every block of actual writing.

2. **Split into sentences** — `lib/segmentation.ts` splits each block into sentences, carefully.

3. **Run the two finders** — `lib/finders.ts` applies the two readability checks and returns the findings.

Each file explains its own reason for existing. `lib/prose.ts`: "Finding the 'body prose' of a page: the actual sentences and paragraphs a reader reads. The readability check needs this, and only this — so this file is the part of the body walk that collects prose, kept small on purpose."

### Stage 1: what counts as prose (`lib/prose.ts`)

"Prose" is defined deliberately. From the header:

> "'Prose' means the visible writing of the page: `<p>` paragraphs, `<li>` list items, and `<blockquote>` quotes. Headings, captions, table cells, code and other bits are NOT prose — a reader does not read them as paragraphs, and grading them as paragraphs would give a nonsense readability score."

The exclusions are a fixed list in the code — `pre`, `code`, `figcaption`, `table`, `script`, `style` are "Subtrees that are never prose — skipped whole, nested prose included". So a menu item in a `<li>` still counts (the README's honest caveat: "a page with a very long sentence in its navigation will mention it"). But table cells and captions never do.

Two details make the collection match what a reader sees. First, prose is reported by its *nearest prose container*: "a `<p>` nested inside a `<blockquote>` reports 'blockquote', so quote prose is never graded as a body paragraph." Second, a double `<br>` splits one element into separate visual paragraphs — "Two or more `<br>` tags in a row ('double `<br>`') separate paragraphs — a reader sees separate paragraphs there, so we report separate paragraphs."

### Stage 2: splitting into sentences (`lib/segmentation.ts`)

Each prose block is one unit, but the checks work on sentences, so `segmentSentences` splits a block into sentences. The interesting part is what it refuses to split. The code keeps a list of words whose trailing period is an abbreviation dot, not the end of a sentence. The comment says "Mr." or "e.g." should NOT split the sentence. The list includes: `mr`, `mrs`, `dr`, `prof`, `st`, `jr`, `sr`, `vs`, `etc`, `e.g`, `i.e`, `approx`, `dept`, `fig`, and more.

It also never splits after a lone capital letter, so initials like "J. R. R. Tolkien" stay intact. The boundary rules "never applies to '!', '?', '…', or runs of punctuation", so "Oh no! Really." still splits.

A companion helper, `countWords`, counts words — and "a 'word' is any chunk containing a letter or digit, so a lone dash or pipe never counts as a word."

### Stage 3: the two finders (`lib/finders.ts`)

`runFinders` runs both checks and merges the findings. The header sets the philosophy: "The checks are 'finders', not graders — they point at problems instead of giving a pass/fail score." Each returns every offending sentence or paragraph, "located and measured, so the reader can fix the text itself."

The two finders differ in scope on purpose: "Sentence length reads all prose; the paragraph finder reads only body `<p>` blocks — a list or quote is not a paragraph a writer would rewrite as one." So long sentences are flagged everywhere. But only real paragraphs get the sentences-per-paragraph check.

## What a Finding looks like

Every problem comes back as one `Finding` with all the information needed to act on it:

```ts
interface Finding {
  finder: "sentence_length" | "sentences_per_paragraph";
  paragraphIndex: number;   // which prose block it came from
  sentenceIndex: number | null; // which sentence inside it (null for paragraph findings)
  text: string;   // the offending text
  measured: number; // word count, or sentence count
  limit: number;  // the limit it exceeded
}
```

The `text` is the whole offending sentence for sentence findings. For paragraph findings it is "a short excerpt of the first sentence (a very long excerpt is not useful in a chat window)" — capped at 100 characters with an ellipsis. Findings come back "in reading order: by paragraph, with a paragraph's own finding after its sentence findings", so the list reads top to bottom the way a person would.

## The answer also says how much was checked

The answer reports `paragraphsScanned` — how many prose blocks the finders actually read.

The count exists because an empty findings list is ambiguous. It can mean the page was checked and found clean. It can also mean no prose was found to check.

A page built entirely by JavaScript has no prose to check. The findings are empty, but the page was not checked. Zero scanned says so.

A non-zero count with an empty list means the page was checked and found clean.

## The thresholds, and that they are defaults

The two rules: flag every sentence with more than 20 words, and every paragraph with more than 5 sentences. These live in `FINDER_DEFAULTS`:

```ts
export const FINDER_DEFAULTS: FinderConfig = {
  sentence_length: { maxWords: 20 },
  sentences_per_paragraph: { maxSentences: 5 },
};
```

The important caveat comes from the code. "Both thresholds come with sensible defaults and can be overridden by a caller. This server just uses the defaults." So the 20-word and 5-sentence limits are *this server's settings*, not a fixed law of readability. They are built to be tuned.

`resolveFinderConfig` does this: "fill any gaps in a caller's settings with the defaults, and clamp every threshold to a positive whole number. Missing or nonsense values fall back to the default." The tests prove both. With no config, `runFinders(blocks)` flags nothing on a short page. With `{ sentence_length: { maxWords: 1 } }`, it flags everything.

### How a caller sets its own limits

The caller can now set its own limits. `check_readability` accepts two optional inputs: `maxWords` and `maxSentences`. Their descriptions are written in the client's vocabulary. `maxWords` is described as "The longest sentence you accept, measured in words. A longer sentence is flagged. Leave it out to use the default of 20." `maxSentences` is described as "The most sentences you accept in one paragraph. A paragraph with more sentences is flagged. Leave it out to use the default of 5."

The flow is short. The handler passes `maxWords` and `maxSentences` to `readabilityAnswer`. It forwards them to `runFinders`. `resolveFinderConfig` does the clamping and the defaults, so nothing is re-implemented.

Nonsense values quietly fall back. A negative or fractional limit is clamped to a positive whole number. A missing limit uses the default. The caller never needs to validate its own input.

Each finding reports the limit it was measured against. When a caller sets `maxWords` to 1, every sentence finding says `limit: 1`. The caller always sees which rule fired.

## Why segmentation is written by hand

The most deliberate choice in the pipeline is how sentences are split. `lib/segmentation.ts` explains it in its header:

> "This is written by hand and deterministic on purpose. We never use the browser's built-in 'Intl.Segmenter' sentence splitter because its answer can change between systems and versions — and our readability scores would change with it. Written by hand means the same input always gives the same output, everywhere."

For a teaching tool whose whole promise is a stable answer, that matters. Two people running the check on different systems should get the *same* findings, down to the last sentence boundary. `CONTEXT.md` fixes the same rule in the shared vocabulary: "Splitting text into sentences is done by hand (`lib/segmentation.ts`) so the answer never changes between systems."

## Sources

- `file:lib/prose.ts` — prose collection, the prose tags, the non-prose subtrees, double-`<br>` handling.
- `file:lib/segmentation.ts` — sentence splitting, the abbreviation list, `countWords`.
- `file:lib/finders.ts` — the two finders, the `Finding` shape, the defaults.
- `file:lib/finders.test.ts` — the tests pinning what gets flagged, where, and with what limits.

## Related

- [[request-flow]]
- [[prose]]
- [[tests]]

## Summary

A readability check runs a page's prose through three files: `lib/prose.ts`, `lib/segmentation.ts`, and `lib/finders.ts`. The first collects the real writing: `<p>`, `<li>`, `<blockquote>` — tables, captions, code, and menus are excluded. The second splits it into sentences, without wrongly splitting at "Dr." or "e.g.". And the third flags every sentence over 20 words and every `<p>` paragraph over 5 sentences.

Every finding is located, quoted, and measured so the reader can fix the text itself. The thresholds are defaults, not laws — they are built to be overridden. The client can set its own limits with the optional `maxWords` and `maxSentences` inputs. The sentence splitter is written by hand, so the same page always gives the same answer on every system.

The answer also says how many prose blocks were checked. An empty findings list never looks like a clean report by accident.
