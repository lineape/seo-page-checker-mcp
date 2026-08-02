---
wiki-standard: v1
name: readability-and-seo
description: Why sentence length and sentences per paragraph matter for readers and search engines
type: topic
sources:
  - url: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
    retrieved: 2026-08-01
  - url: file:lib/analyze.ts
    retrieved: 2026-08-02
  - url: file:lib/finders.ts
    retrieved: 2026-08-01
  - url: file:README.md
    retrieved: 2026-08-01
---

# Readability and SEO: why sentence length and paragraph size matter

> The readability tool checks two simple things — no sentence longer than 20 words, no paragraph with more than 5 sentences. The reason both matter is readers. Hard text makes people leave. Search engines are built to reward content people are satisfied with.

## One tool, two rules of thumb

`check_readability` reads a page's writing and reports every place that is likely too hard to read. The README sums it up: "Every sentence that is too long (more than 20 words) and every paragraph with too many sentences (more than 5), each located, quoted, and measured."

Two rules, but one idea underneath: text that makes a reader work too hard loses the reader.

## Why hard-to-read text drives readers away

Long sentences hide the main point. A long, unbroken paragraph is hard to begin reading. Readers do not force themselves to finish it; they leave. That matters to search engines because of what they are trying to do. Google describes its own goal plainly: "Google's automated ranking systems are designed to prioritize helpful, reliable information that's created to benefit people, and not content that's created to manipulate search engine rankings."

"Helpful, reliable" is measured by whether content does its job for the person reading it. Google's self-assessment questions for content creators are revealing. First: "After reading your content, will someone leave feeling they've learned enough about a topic to help achieve their goal?" Second: "Will someone reading your content leave feeling like they've had a satisfying experience?" A 60-word sentence and a 10-sentence paragraph both work against "learned enough" and "satisfying experience."

None of this is a specific scoring rule. Google says it has no preferred word count: "Are you writing to a particular word count because you've heard or read that Google has a preferred word count? (No, we don't.)" The connection to rankings is indirect. Readable text keeps people on the page and helps them find what they need. And "Google's core ranking systems look to reward content that provides a good page experience."

## What the finders measure — and the defaults

The two checks live in lib/finders.ts as two "finders." The defaults are set in one place:

```ts
export const FINDER_DEFAULTS: FinderConfig = {
  sentence_length: { maxWords: 20 },
  sentences_per_paragraph: { maxSentences: 5 },
};
```

- **Sentence length** — flags every sentence longer than 20 words.
- **Sentences per paragraph** — flags every paragraph with more than 5 sentences. This finder only grades real `<p>` paragraphs, because "a list or quote is not a paragraph a writer would rewrite as one." (What counts as prose, and why, is the [[prose]] page.)

The thresholds are defaults, not laws: "Both thresholds come with sensible defaults and can be overridden by a caller. This server just uses the defaults." You can think of them as shared assumptions about what ordinary readers handle comfortably.

A client can set its own limits. `check_readability` accepts two optional inputs: `maxWords` and `maxSentences`. The server passes them to `readabilityAnswer`, which forwards them to the finders. So a writer can check a page against their own style guide.

Missing or nonsense values quietly fall back. A negative or fractional limit is clamped to a safe positive whole number. A missing limit uses the default.

## What a Finding looks like

A "finder" doesn't hand out a score; it hands back findings. The header of lib/finders.ts is explicit: "The checks are 'finders', not graders — they point at problems instead of giving a pass/fail score."

Each finding locates the problem. It names the paragraph, the sentence inside it, the offending text, the measured value, and the limit it exceeded. For a paragraph finding the text is deliberately shortened. The code comment says: "a very long excerpt is not useful in a chat window."

So the tool's answer is a list you can act on: this sentence here, 28 words, limit 20. Fix it or leave it — you decide, not the tool.

Each finding also reports the limit it was measured against. When a client sets `maxWords` to 1, the findings say `limit: 1`. The client always knows which rule fired.

## The answer also says how much it checked

The answer lists the findings. It also reports `paragraphsScanned` — how many prose blocks the check actually read.

The count exists because an empty findings list is ambiguous. It can mean the page was checked and found clean. It can also mean there was no prose to check.

A page that renders everything with JavaScript is the real example. The server fetches HTML with no prose in it. The findings are empty, but the page was not checked. Zero scanned says so.

A non-zero count with an empty list means the page was checked and found clean.

## The honest caveat

Readability is about readers first, rankings second. Google's own framing: "SEO can be a helpful activity when it is applied to people-first content, rather than search engine-first content."

Short sentences are not a trick for better rankings. They are one part of writing content people finish.

And this tool is only a small piece of that. The README is upfront: "it is not the full audit... this is deliberately just two of its building blocks, kept small enough to read."

A clean readability report means the writing is easy to read. It is not a promise that the page will rank.

## Sources

- Google, "Creating Helpful, Reliable, People-First Content" — https://developers.google.com/search/docs/fundamentals/creating-helpful-content (retrieved 2026-08-01)
- This repo's `lib/finders.ts` (retrieved 2026-08-01)
- This repo's `README.md` (retrieved 2026-08-01)

## Related

- [[readability-pipeline]] — how a page's prose becomes findings, step by step
- [[seo-foundation]] — the other tool's subject: the page's metadata
- [[prose]] — what the tool reads as "the page's writing"

## Summary

The readability tool flags every sentence over 20 words and every paragraph over 5 sentences, locating and measuring each one. The reason is readers: hard-to-read text loses people. Google's systems "are designed to prioritize helpful, reliable information that's created to benefit people." The client can set its own limits with the optional `maxWords` and `maxSentences` inputs.

There is no word-count rule — Google says so explicitly. So the connection to rankings is indirect and unguaranteed. Treat the findings as a readability checklist for people, not a score search engines will reward.

The answer also says how much prose it read. A page with no prose is never mistaken for a clean page.
