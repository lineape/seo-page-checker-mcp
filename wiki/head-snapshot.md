---
wiki-standard: v1
name: head-snapshot
description: "lib/headSnapshot.ts + lib/head.ts: turning fetched HTML into the inspect_page answer."
type: topic
sources:
  - url: file:lib/headSnapshot.ts
    retrieved: 2026-08-01
  - url: file:lib/head.ts
    retrieved: 2026-08-01
  - url: file:lib/headSnapshot.test.ts
    retrieved: 2026-08-01
---

# The `inspect_page` answer: a head snapshot

> lib/headSnapshot.ts + lib/head.ts: turning fetched HTML into the inspect_page answer.

## What `inspect_page` returns

`inspect_page(url)` answers one question: what does this page's SEO foundation look like? The answer is built by `lib/headSnapshot.ts`, which calls itself "a snapshot of a page's on-page SEO foundation — Title, meta description, canonical, Open Graph tags, robots meta, heading outline, and image-alt coverage — as one stable JSON shape."

The full shape (`InspectPageSnapshot`) has one field per SEO element:

```ts
interface InspectPageSnapshot {
  url: string;
  title: string;
  metaDescription: string;
  canonical: string;
  ogTags: OgTag[];
  robotsMeta: string;
  headingOutline: HeadingOutline;
  imageAltCoverage: ImageAltCoverage;
}
```

Two of those fields are little objects of their own. `HeadingOutline` counts "how many of each heading level the page uses" (h1 through h6) and lists "the visible text of each heading, in page order". `ImageAltCoverage` holds "every `<img>` on the page", "how many of those have no alt attribute", and — deliberately — "The src of each missing-alt image, so the problem is easy to find". The point of the snapshot is that a human can read it and immediately know what to fix. That is why the missing-image srcs are included instead of only a count.

## How each field is read

### Title and meta, through one shared helper

Reading the `<title>` and `<meta>` tags is in a separate tiny file, `lib/head.ts`. So both tools use the exact same reading. Its header explains why: "Both tools reach for the same two helpers here, so if one reading ever drifts, it drifts for every tool at once."

`titleOf` is "The page's title, with stray whitespace trimmed away" — `titleOf(document)` returns `document.title.trim()`. `metaContentOf` reads the content of a `<meta name="...">` tag, trimmed, or `""` if absent. The snapshot calls it three times: for `description`, for `robots`, and for whichever other meta it needs. So the meta description and the robots meta are read by the same helper, with a different name.

### Canonical

`canonicalOf` looks for a `<link rel="canonical">` tag and reads its `href`, or returns `""` "if it does not declare one".

The function comment describes it as "The page's canonical URL".

### Open Graph tags

`ogTagsOf` walks the page for every `<meta property="og:...">` tag. The selector is `meta[property^="og:"]`. It returns each as a pair of property name and content, in page order. The function comment: "Every `<meta property="og:...">` tag, in page order." Tags like `twitter:card` are deliberately excluded because they do not start with `og:`.

### Heading outline

`headingOutlineOf` scans for every `<h1>` to `<h6>`, counts each level, and collects the visible text of every non-empty heading "in page order". A heading's `textContent` is read and trimmed. An empty heading is skipped. So an empty `<h1></h1>` counts toward the h1 total but adds no text to the outline list.

### Image alt coverage

`imageAltCoverageOf` counts every `<img>`, then counts "how many of those have no alt attribute" by checking `image.hasAttribute("alt")`. Note what this means: an image with `alt=""` (present but empty) is *not* flagged as missing — the test confirms this, titled "flags images missing alt, skipping alt-bearing ones including empty-alt". The src of each genuinely missing one is collected so the reader can find it.

## The "missing = empty string, not error" philosophy

The most important design choice in this file is what happens when a page is *missing* something. The header states it directly:

> "When a value is missing, it comes back as an empty string or a zero count — not an error. That is deliberate: 'no title tag' is useful SEO information, not a crash."

A page with no `<title>` should not make the tool fail. It should report `title: ""`, because that is exactly what your employer needs to know. A page with no headings reports all zeros and an empty list.

The test "reports empty strings and zero counts when nothing is present" pins this behaviour: an empty page yields `title: ""`, `canonical: ""`, `ogTags: []`, every heading count zero, and `imageAltCoverage` all zeros. A "missing" result and a "present" result are both normal answers.

The only step that is special is reading the page.

The whole file is built to make that easy: it "only reads the document it is handed (never the network), so it can be tested with canned HTML." The parsing happens before this file runs, in lib/analyze.ts. There is no network call and no waiting. The input is a parsed document, and the output is a snapshot.

## Sources

- `file:lib/headSnapshot.ts` — `buildHeadSnapshot` and the per-field readers that assemble the `InspectPageSnapshot`.
- `file:lib/head.ts` — `titleOf` and `metaContentOf`, the two shared helpers.
- `file:lib/headSnapshot.test.ts` — the tests pinning the shape and the empty-when-missing behaviour.

## Related

- [[request-flow]]
- [[head-and-meta]]
- [[html-and-dom]]

## Summary

`inspect_page`'s answer is one stable JSON shape. Each field covers one SEO element. These are title, meta description, canonical, Open Graph tags, robots meta, heading outline, and image-alt coverage. Each field is read by a small dedicated helper. Title and meta use the shared `lib/head.ts` helpers, so every tool reads them identically.

Missing content comes back as an empty string or a zero count, never an error. "No title tag" is itself useful SEO information. The shape is deliberately built so a human can see quickly which element to fix. The src of every missing-alt image is included, so the problem is easy to find.
