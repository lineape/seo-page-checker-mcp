---
wiki-standard: v1
name: seo-foundation
description: "Why the head fields inspect_page reads matter to search engines: title, description, canonical, OG, robots, headings, alt"
type: topic
sources:
  - url: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
    retrieved: 2026-08-01
  - url: https://developers.google.com/search/docs/appearance/title-link
    retrieved: 2026-08-01
  - url: https://ogp.me/
    retrieved: 2026-08-01
  - url: file:lib/headSnapshot.ts
    retrieved: 2026-08-01
---

# SEO foundation: the fields `inspect_page` reads and why they matter

> `inspect_page` reads the fields that tell search engines what a page is and how to show it. It also checks whether to show the page at all. These fields are the page's on-page SEO foundation. Knowing why each field exists turns a list of values into a checklist you can act on.

## What inspect_page reads

`inspect_page` is the tool that answers "what does this page's SEO foundation look like?" The README sums it up: a snapshot of "Title, meta description, canonical URL, Open Graph tags, robots meta, heading outline (H1–H6), and image-alt coverage."

In code, `buildHeadSnapshot` (lib/headSnapshot.ts:60) collects exactly that, one field at a time, from the page's HTML.

Each field is one line in that snapshot. Each one answers a different question a search engine asks about your page.

## Title — the search-result headline

Google calls the headline of a search result a *title link*: "the title of a search result on Google Search and other properties (for example, Google News) that links to the web page." It matters because "it's often the primary piece of information people use to decide which result to click."

The title link does not come only from the `<title>` tag. Google's list of sources includes "Content in `<title>` elements," "Heading elements, such as `<h1>` elements," and "Content in `og:title` `meta` tags" — so the `<title>` is your best option, not the only one.

`inspect_page` reads it via `titleOf(document)` and reports it as the `title` field.

## Meta description — the blurb under the title

The text under the title link is the *snippet*, and Google is honest about how it is built: "The snippet is sourced from the actual content of the page the search result is linking to... Occasionally the snippet may be sourced from the contents of the meta description tag, which is typically a succinct, one- or two-sentence summary of the page."

Your meta description is an *influence*, not a guarantee. A good one describes the page so well that Google uses it verbatim. The snapshot reports it as `metaDescription`.

## Canonical — the "real" URL

When the same content appears at several addresses, search engines must pick one to show. Google's guide explains: "Search engines choose a single URL (the canonical URL) to show users, per piece of content." A page declares its preference with a `<link rel="canonical">` tag — "the page's declared 'main' URL," as this repo's CONTEXT.md puts it. If the page says nothing, Google decides for itself. The snapshot reads that tag in `canonicalOf` (lib/headSnapshot.ts:79). It reports the address, or an empty string when the page doesn't declare one.

## Open Graph tags — how the page appears when shared

Open Graph is the standard for describing a page to social platforms: "The Open Graph protocol enables any web page to become a rich object in a social graph."

The four required properties — `og:title`, `og:type`, `og:image`, `og:url` — decide what a shared link looks like. That is true on Facebook, LinkedIn, or a messaging app. These tags also matter for SEO. Google lists "Content in `og:title` `meta` tags" among its title-link sources.

`inspect_page` collects every `og:` tag in page order (`ogTagsOf`), so you can see what a shared link would say.

## Robots meta — whether to index and follow

You want most pages to appear in search results, but not all of them. Google: "Google supports various ways that lets you opt out of crawling and indexing of your URLs."

The `<meta name="robots">` value is one of them.

`noindex` tells Google not to show a page. `nofollow` tells it not to follow the page's links. The snapshot reports the raw value (`robotsMeta`). It lets you see a page that sends a message its owner forgot about.

## Headings — the page's outline

Headings (H1–H6) are a page's section titles, and readers navigate by them. Google's advice for good content: "Break up long content into paragraphs and sections, and provide headings to help users navigate your pages." Headings also help build the title link. The snapshot's `headingOutline` counts each level and lists each heading's visible text in page order. This is a quick way to see the outline a reader (and a search engine) actually gets.

## Image alt — how images are understood

A search engine can't see a picture; it reads the `alt` attribute instead. "Alt text is a short, but descriptive piece of text that explains the relationship between the image and your content. It helps search engines understand what your image is about."

`inspect_page` reports total images, how many are missing `alt`, and the `src` of each missing one (`imageAltCoverage`). So you can see exactly which image needs a fix.

## How inspect_page turns that into a snapshot

The snapshot is built from the fetched HTML alone: "It only reads the document it is handed (never the network), so it can be tested with canned HTML."

And a missing value is information, not an error: "When a value is missing, it comes back as an empty string or a zero count — not an error. That is deliberate: 'no title tag' is useful SEO information, not a crash."

That is why the tool never fails on a page with no description — it tells you so.

## Foundation, not a guarantee

None of this guarantees a top ranking. Google is explicit: "There are no secrets here that'll automatically rank your site first in Google (sorry!)."

Even the basics earn only a *chance*: "While there's no guarantee that any particular site will be added to Google's index, sites that follow the Search Essentials are more likely to show up in Google's search results."

And these fields are only the *on-page foundation* — what is on the page itself. How the page ranks also depends on things this snapshot never looks at. It depends on links from other sites, and on technical crawl behaviour — how easily search engines can read the page. The search algorithm also keeps changing. Treat `inspect_page` as a foundation check, not a prediction.

## Sources

- Google, "SEO Starter Guide: The Basics" — https://developers.google.com/search/docs/fundamentals/seo-starter-guide (retrieved 2026-08-01)
- Google, "Influencing Title Links in Google Search" — https://developers.google.com/search/docs/appearance/title-link (retrieved 2026-08-01)
- Open Graph protocol — https://ogp.me/ (retrieved 2026-08-01)
- This repo's `lib/headSnapshot.ts` (retrieved 2026-08-01)

## Related

- [[head-and-meta]] — the invisible head fields themselves, as HTML
- [[head-snapshot]] — how the snapshot is built in code
- [[readability-and-seo]] — the other tool's subject: the page's writing, not its metadata

## Summary

`inspect_page` reads the seven fields that tell search engines what a page is. They are title, meta description, canonical, Open Graph tags, robots meta, headings, and image alt. Each field answers one question. It describes what a search result says, whether to show the page at all, and how the page is understood.

Google is honest that none of it guarantees rankings. It is the on-page foundation that makes a page *eligible* to rank. The snapshot deliberately reports missing values as empty strings or zero counts, because "no title tag" is useful SEO information, not an error.
