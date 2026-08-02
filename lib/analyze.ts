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
 * The limits a caller may set, all optional. This is the same shape the
 * finders already understand (see lib/finders.ts), so the server passes it
 * through unchanged. An omitted or nonsense value falls back to a safe
 * default inside the finders.
 */
export interface ReadabilityConfig {
  /** The caller's own sentence-length limit, in words. */
  sentence_length?: { maxWords?: number };
  /** The caller's own sentences-per-paragraph limit. */
  sentences_per_paragraph?: { maxSentences?: number };
}

/**
 * The check_readability answer. It reads a document the caller already parsed
 * and builds only this one answer — the readability findings.
 *
 * `config` is optional. When present, the finders use the caller's own limits
 * instead of the defaults. This is how a client checks a page against its own
 * style guide. The caller never has to clamp its own values: the finders turn
 * nonsense input into safe defaults.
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
  config?: ReadabilityConfig,
): { url: string; paragraphsScanned: number; findings: Finding[] } {
  // Collect the prose blocks once, then use that same list for the count and
  // for the findings. They always agree because they read the same blocks.
  const blocks = proseBlocksOf(document);
  return {
    url: finalUrl,
    paragraphsScanned: blocks.length,
    findings: runFinders(blocks, config),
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
