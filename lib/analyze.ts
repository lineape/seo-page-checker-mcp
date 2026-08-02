/**
 * WHAT THIS FILE IS
 * -----------------
 * The single place that runs BOTH tools against a page's HTML. The MCP server
 * (api/mcp.ts) calls this after a successful fetch; the tests call it with
 * canned HTML so they never touch the network.
 *
 * Keeping this one step in its own file means "feed it a page, get both
 * answers" is a single, testable idea instead of being spread across the
 * server wiring.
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
  readability: { url: string; findings: Finding[] };
}

/** Analyze already-fetched HTML with both tools. */
export function analyzePage(
  html: string,
  finalUrl: string,
  dom: AuditDom,
): AnalyzePageResult {
  return {
    head: buildHeadSnapshot(html, finalUrl, dom),
    readability: {
      url: finalUrl,
      findings: runFinders(proseBlocksOf(html, dom)),
    },
  };
}
