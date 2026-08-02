/**
 * WHAT THIS FILE IS
 * -----------------
 * The "inspect_page" tool's answer: a snapshot of a page's on-page SEO
 * foundation — Title, meta description, canonical, Open Graph tags, robots
 * meta, heading outline, and image-alt coverage — as one stable JSON shape.
 *
 * The caller (lib/analyze.ts) parses the HTML once and hands this file the
 * parsed document. It only reads the document it is handed (never the
 * network), so it can be tested with canned HTML. When a value is missing, it
 * comes back as an empty string or a zero count — not an error. That is
 * deliberate: "no title tag" is useful SEO information, not a crash.
 */
import { metaContentOf, titleOf } from "./head";

export interface OgTag {
  /** The Open Graph property, e.g. "og:title". */
  property: string;
  content: string;
}

export interface HeadingOutline {
  /** How many of each heading level the page uses. */
  h1: number;
  h2: number;
  h3: number;
  h4: number;
  h5: number;
  h6: number;
  /** The visible text of each heading, in page order. */
  headings: string[];
}

export interface ImageAltCoverage {
  /** Every <img> on the page. */
  total: number;
  /** How many of those have no alt attribute. */
  imagesMissingAlt: number;
  /** The src of each missing-alt image, so the problem is easy to find. */
  missingAltSources: string[];
}

/** The full shape inspect_page returns. */
export interface InspectPageSnapshot {
  url: string;
  title: string;
  metaDescription: string;
  canonical: string;
  ogTags: OgTag[];
  robotsMeta: string;
  headingOutline: HeadingOutline;
  imageAltCoverage: ImageAltCoverage;
}

type HeadingLevel = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

const HEADING_SELECTOR = "h1, h2, h3, h4, h5, h6";

/**
 * Build the full snapshot from a parsed document and the page's final URL.
 * The caller already turned the HTML into a document; this function only
 * reads it. It never parses HTML itself.
 */
export function buildHeadSnapshot(
  document: Document,
  finalUrl: string,
): InspectPageSnapshot {
  return {
    url: finalUrl,
    title: titleOf(document),
    metaDescription: metaContentOf(document, "description"),
    canonical: canonicalOf(document),
    ogTags: ogTagsOf(document),
    robotsMeta: metaContentOf(document, "robots"),
    headingOutline: headingOutlineOf(document),
    imageAltCoverage: imageAltCoverageOf(document),
  };
}

/** The page's canonical URL, or "" if it does not declare one. */
function canonicalOf(document: Document): string {
  return (
    document
      .querySelector('link[rel="canonical"]')
      ?.getAttribute("href")
      ?.trim() ?? ""
  );
}

/** Every <meta property="og:..."> tag, in page order. */
function ogTagsOf(document: Document): OgTag[] {
  const tags: OgTag[] = [];
  for (const meta of document.querySelectorAll('meta[property^="og:"]')) {
    tags.push({
      property: meta.getAttribute("property") ?? "",
      content: meta.getAttribute("content") ?? "",
    });
  }
  return tags;
}

/** Counts per heading level plus the headings' visible text, in page order. */
function headingOutlineOf(document: Document): HeadingOutline {
  const outline: HeadingOutline = {
    h1: 0,
    h2: 0,
    h3: 0,
    h4: 0,
    h5: 0,
    h6: 0,
    headings: [],
  };
  for (const heading of document.querySelectorAll(HEADING_SELECTOR)) {
    const level = heading.tagName.toLowerCase() as HeadingLevel;
    outline[level] += 1;
    const text = heading.textContent?.trim() ?? "";
    if (text) outline.headings.push(text);
  }
  return outline;
}

/** Image counts plus the src of every image that is missing an alt. */
function imageAltCoverageOf(document: Document): ImageAltCoverage {
  const images = document.querySelectorAll("img");
  const missingAltSources: string[] = [];
  for (const image of images) {
    if (image.hasAttribute("alt")) continue;
    missingAltSources.push(image.getAttribute("src") ?? "");
  }
  return {
    total: images.length,
    imagesMissingAlt: missingAltSources.length,
    missingAltSources,
  };
}
