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

/**
 * The meta names this helper is allowed to read.
 *
 * The list is fixed on purpose. The helper puts the name into a selector
 * that finds the tag, like `meta[name="description"]`. If any text were
 * allowed, a page with a crafted tag could change what the selector finds.
 * That trick is called "selector injection". This repo teaches the safe
 * pattern, so the helper accepts only the two names below. TypeScript
 * refuses to compile a call that uses any other name.
 */
export type MetaName = "description" | "robots";

/** The content of a known <meta name="..."> tag, trimmed, or "" if absent. */
export function metaContentOf(document: Document, name: MetaName): string {
  return (
    document
      .querySelector(`meta[name="${name}"]`)
      ?.getAttribute("content")
      ?.trim() ?? ""
  );
}
