/**
 * WHAT THIS FILE IS
 * -----------------
 * The one place that turns a page's HTML into a DOM, and the builders that
 * turn that one DOM into answers. The MCP server (api/mcp.ts) parses the
 * fetched HTML once, then computes only the answer the client asked for:
 * inspectAnswer for inspect_page, readabilityAnswer for check_readability.
 * Neither tool ever builds the other tool's answer.
 *
 * analyzePage still returns both answers side by side. The tests call it
 * with canned HTML so they never touch the network. That "both answers"
 * shape exists for the tests only: it proves both tools in one call. The
 * server uses the single-answer functions instead, so a call never parses
 * the page twice and never builds an answer it throws away.
 */
import type { AuditDom } from "./dom";
import type { InspectPageSnapshot } from "./headSnapshot";
import { buildHeadSnapshot } from "./headSnapshot";
import { proseBlocksOf } from "./prose";
import type { Finding } from "./finders";
import { runFinders } from "./finders";

/** The two answers, side by side. */
export interface AnalyzePageResult {
  head: InspectPageSnapshot;
  readability: { url: string; paragraphsScanned: number; findings: Finding[] };
}

/**
 * THE one parse. Turn a page's HTML into a DOM document, through the DOM
 * seam. Every answer reads the document this function builds, so a page is
 * parsed exactly once per call.
 */
export function parsePage(html: string, dom: AuditDom): Document {
  return dom.parse(html, "text/html");
}

/**
 * The inspect_page answer. It reads a document the caller already parsed and
 * builds only this one answer — the SEO snapshot.
 */
export function inspectAnswer(
  document: Document,
  finalUrl: string,
): InspectPageSnapshot {
  return buildHeadSnapshot(document, finalUrl);
}

/**
 * The check_readability answer. It reads a document the caller already parsed
 * and builds only this one answer — the readability findings.
 *
 * The answer also says how many prose blocks were actually checked
 * (paragraphsScanned). This matters because an empty findings list has two
 * meanings. It can mean "checked and clean". It can also mean "there was no
 * prose to check" — a page rendered entirely by JavaScript, for example. The
 * count tells those two cases apart: zero means nothing was checked.
 */
export function readabilityAnswer(
  document: Document,
  finalUrl: string,
): { url: string; paragraphsScanned: number; findings: Finding[] } {
  // Collect the prose blocks once, then use that same list for the count and
  // for the findings. They always agree because they read the same blocks.
  const blocks = proseBlocksOf(document);
  return {
    url: finalUrl,
    paragraphsScanned: blocks.length,
    findings: runFinders(blocks),
  };
}

/**
 * Analyze already-fetched HTML with both tools, parsing the HTML exactly
 * once. This "both answers" shape exists for the tests: it proves both tools
 * in one call. The server does not use it — the server parses once itself and
 * calls inspectAnswer or readabilityAnswer instead.
 */
export function analyzePage(
  html: string,
  finalUrl: string,
  dom: AuditDom,
): AnalyzePageResult {
  const document = parsePage(html, dom);
  return {
    head: inspectAnswer(document, finalUrl),
    readability: readabilityAnswer(document, finalUrl),
  };
}
