/**
 * WHAT THIS FILE IS
 * -----------------
 * The "browser" our tools need. The checks work against a web page's structure
 * (the DOM — the tree of titles, paragraphs, links and images that makes up a
 * page). But this server is NOT a browser. So we define a tiny contract here:
 *
 *   "Give me something that can turn a string of HTML into a DOM document,
 *    and the checks will never need to know which library you used."
 *
 * The real implementation lives in nodeDom.ts, which uses a library called
 * jsdom to read HTML without ever opening a browser window. Keeping the two
 * apart means the checks never mention jsdom by name — easy to swap, easy to
 * test, and each file has exactly one job.
 */
export interface AuditDom {
  /** Turn a string of HTML into a parsed web-page structure. */
  parse(markup: string, type: "text/html"): Document;
}
