---
wiki-standard: v1
name: head-and-meta
description: "The invisible parts search engines read: title, meta description, canonical, Open Graph tags, robots."
type: topic
sources:
  - url: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meta
    retrieved: 2026-08-01
  - url: https://ogp.me/
    retrieved: 2026-08-01
  - url: file:lib/head.ts
    retrieved: 2026-08-01
  - url: file:lib/headSnapshot.ts
    retrieved: 2026-08-01
---

# The <head>: the invisible parts search engines read

> The invisible parts search engines read: title, meta description, canonical, Open Graph tags, robots.

## What the <head> holds

Every web page has two main parts: the visible `<body>` and the invisible `<head>`. `CONTEXT.md` describes the head like this:

> "Head — the top section of a page, invisible to readers but read by search engines: the `<title>` and the `<meta>` tags."

The head is where a page describes itself. Readers never see this part, but search engines read it carefully. There are two kinds of tags here:

- The `<title>` tag — the headline of the page.
- `<meta>` tags — small pieces of information about the page.

MDN, the web's main reference, explains what `<meta>` is for:

> "The `<meta>` HTML element represents metadata that cannot be represented by other meta-related elements, such as `<base>`, `<link>`, `<script>`, `<style>`, or `<title>`."

**Metadata** means "data about data" — that is, information *about* the page, not the page's content.

## How a <meta> tag works: name and content

A `<meta>` tag carries a label and a value. MDN says:

> "The `name` and `content` attributes can be used together to provide document metadata in terms of name-value pairs, with the `name` attribute giving the metadata name, and the `content` attribute giving the value."

The **name** says what kind of information it is. The **content** holds the actual value. This is the example MDN shows for a description:

```html
<meta
  name="description"
  content="The HTML reference describes all elements and attributes of HTML, including global attributes that apply to all elements." />
```

## The fields inspect_page reads

`inspect_page` reads the head fields one by one. Each field answers one question a search engine asks. (The page [[seo-foundation]] explains the SEO reasoning in detail. This page is about what the fields are and how the code reads them.)

### Title

The page's `<title>` — the headline shown in search results. The code reads it with `titleOf(document)`, which returns `document.title.trim()` — the title text with stray spaces removed.

### Meta description

The `<meta name="description">` text — the short paragraph shown under the title in search results. The code reads it with `metaContentOf(document, "description")`.

### Canonical

The `<link rel="canonical">` tag — the page's declared "main" URL, used when the same content is available at several addresses. The code reads it in `canonicalOf`. It looks for a link tag with `rel="canonical"` and returns its `href`, or "" "if it does not declare one."

### Open Graph tags

`<meta property="og:...">` tags — how the page describes itself when shared on social media. The Open Graph protocol site explains:

> "The Open Graph protocol enables any web page to become a rich object in a social graph."

The tags live in the page's head:

> "you'll place additional `<meta>` tags in the `<head>` of your web page."

The protocol lists four required properties: `og:title`, `og:type`, `og:image`, and `og:url`. The code collects every `og:` tag in page order in `ogTagsOf` — the selector is `meta[property^="og:"]`.

### Robots

The `<meta name="robots">` value — what the page tells search engines about indexing it and following its links. `CONTEXT.md`: "the `<meta name="robots">` value telling search engines whether to index the page and follow its links." The code reads it with the same helper, `metaContentOf(document, "robots")`.

## How lib/head.ts and lib/headSnapshot.ts read them

Two files share the reading work.

`lib/head.ts` has the two small helpers every tool uses: `titleOf` and `metaContentOf`. Its header explains why they are shared: "Both tools reach for the same two helpers here, so if one reading ever drifts, it drifts for every tool at once."

`lib/headSnapshot.ts` assembles the full answer.

`buildHeadSnapshot(document, finalUrl)` reads a document the caller already parsed and calls each reader for its field. It describes its own job as "a snapshot of a page's on-page SEO foundation — Title, meta description, canonical, Open Graph tags, robots meta, heading outline, and image-alt coverage — as one stable JSON shape."

One design choice matters when you read the answers. A missing field is not an error:

> "When a value is missing, it comes back as an empty string or a zero count — not an error. That is deliberate: 'no title tag' is useful SEO information, not a crash."

A page with no description reports `metaDescription: ""`. That empty value is exactly the information the tool exists to give you.

## Why this matters here

This server answers two SEO questions. The `inspect_page` tool's whole answer is these head fields, read from the DOM tree described in [[html-and-dom]]. Understanding each field turns the tool's output from a list of names into a checklist you can act on. The named helper for each one makes the mapping easy to see. The strategy behind each field, and what search engines do with it, is explained in [[seo-foundation]].

## Sources

- MDN, "`<meta>` HTML metadata element" — https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meta (retrieved 2026-08-01)
- Open Graph protocol — https://ogp.me/ (retrieved 2026-08-01)
- This repo's `lib/head.ts` (retrieved 2026-08-01)
- This repo's `lib/headSnapshot.ts` (retrieved 2026-08-01)

## Related

- [[html-and-dom]] — the page structure: tags, the DOM tree, head vs body
- [[seo-foundation]] — why each of these fields matters to search engines
- [[head-snapshot]] — how the whole snapshot is built in code

## Summary

The `<head>` holds the invisible parts of a page that search engines read. These parts are the title, the meta description, the canonical link, the Open Graph tags, and the robots meta. Each field is a name-and-value pair.

`inspect_page` reads every one with a small named helper in `lib/head.ts` and `lib/headSnapshot.ts`. A missing field comes back as an empty string, not an error, because "no title tag" is itself useful SEO information. Together these fields are the page's on-page SEO foundation.
