/**
 * WHAT THIS FILE IS
 * -----------------
 * Small helpers for reading the <head> section of a page: its <title> and its
 * <meta> tags. Both tools reach for the same two helpers here, so if one
 * reading ever drifts, it drifts for every tool at once.
 *
 * These are "pure" functions: they only touch the document they are given,
 * never the network.
 */

/** The page's title, with stray whitespace trimmed away. */
export function titleOf(document: Document): string {
  return document.title.trim();
}

/** The content of a <meta name="..."> tag, trimmed, or "" if absent. */
export function metaContentOf(document: Document, name: string): string {
  return (
    document
      .querySelector(`meta[name="${name}"]`)
      ?.getAttribute("content")
      ?.trim() ?? ""
  );
}
