/**
 * WHAT THIS FILE IS
 * -----------------
 * The real "browser" for our server: a library called jsdom that can read HTML
 * and build a DOM document in memory, with no window on screen. Anything a
 * real browser would give us — DOMParser, the text-walker — jsdom provides, so
 * the checks run exactly as they would in a browser.
 */
import { JSDOM } from "jsdom";
import type { AuditDom } from "./dom";

/** One jsdom window's parser, wrapped to look like our AuditDom. */
export function createNodeDom(): AuditDom {
  const { window } = new JSDOM("");
  return {
    parse: (markup, type) =>
      new window.DOMParser().parseFromString(markup, type),
  };
}
