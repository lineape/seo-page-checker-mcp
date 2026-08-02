/**
 * WHAT THIS FILE IS
 * -----------------
 * The entire MCP server, in one file. This is what a tool like Claude Code
 * talks to when you give it the server's URL.
 *
 * MCP ("Model Context Protocol") is a standard way for AI assistants to call
 * tools. A server like this one publishes a list of tools and answers
 * requests to run them. Claude Code sends: "what tools do you have?" then
 * "run check_readability on https://example.com". This file handles both.
 *
 * This file is a Vercel Function: Vercel sees a file in the api/ folder and
 * turns it into a live internet endpoint at /api/mcp — no web framework, no
 * build step, nothing else. The one export at the bottom is everything Vercel
 * needs: a function that takes a web request and returns a web response.
 *
 * The two tools:
 *   - inspect_page(url)      — a snapshot of the page's SEO foundation
 *   - check_readability(url) — sentence-length and sentences-per-paragraph
 *                              issues in the page's prose
 *
 * The real work is in lib/: each tool fetches the page (lib/fetch.ts),
 * then gives the HTML to lib/analyze.ts, which produces the answer.
 */
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { fetchPage, type FetchPageResult } from "../lib/fetch";
import { createNodeDom } from "../lib/nodeDom";
import { inspectAnswer, parsePage, readabilityAnswer } from "../lib/analyze";

// One DOM adapter for the whole server: jsdom reads the HTML each tool fetches.
const dom = createNodeDom();

/** The URL argument every tool shares, described in the client's vocabulary. */
const urlArg = z.object({
  url: z.string().describe(
    "The public URL of the page to inspect, e.g. https://example.com/about",
  ),
});

/**
 * The check_readability arguments: the URL plus two optional readability
 * limits. A client can check a page against its own style guide by setting
 * them. The limits are described in the client's vocabulary, not in code
 * words. This schema starts from the shared urlArg and adds the two limits
 * on top.
 */
const readabilityArgs = urlArg.extend({
  maxWords: z
    .number()
    .optional()
    .describe(
      "The longest sentence you accept, measured in words. A longer sentence is flagged. Leave it out to use the default of 20.",
    ),
  maxSentences: z
    .number()
    .optional()
    .describe(
      "The most sentences you accept in one paragraph. A paragraph with more sentences is flagged. Leave it out to use the default of 5.",
    ),
});

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "inspect_page",
      {
        title: "Inspect a page's SEO foundation",
        description:
          "Fetch a public web page and return its on-page SEO foundation as a structured snapshot: the Title, meta description, canonical, Open Graph tags, robots meta, heading outline (H1-H6), and image-alt coverage.",
        inputSchema: urlArg,
      },
      async ({ url }) => {
        const page = await fetchPage(url);
        if (!page.ok) return fetchFailure(page);
        // Parse the page once. This tool reads only its own answer from it.
        const document = parsePage(page.html, dom);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                inspectAnswer(document, page.finalUrl),
                null,
                2,
              ),
            },
          ],
        };
      },
    );

    server.registerTool(
      "check_readability",
      {
        title: "Check a page's readability",
        description:
          "Fetch a public web page and run the readability finders over its body prose — sentence length and sentences per paragraph — returning each offending sentence or paragraph, located and measured.",
        inputSchema: readabilityArgs,
      },
      async ({ url, maxWords, maxSentences }) => {
        const page = await fetchPage(url);
        if (!page.ok) return fetchFailure(page);
        // Parse the page once. This tool reads only its own answer from it.
        const document = parsePage(page.html, dom);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                // Pass the caller's own limits down to the finders. Omitted
                // or nonsense values fall back to the defaults in finders.ts.
                readabilityAnswer(document, page.finalUrl, {
                  sentence_length: { maxWords },
                  sentences_per_paragraph: { maxSentences },
                }),
                null,
                2,
              ),
            },
          ],
        };
      },
    );
  },
  {
    // This name and version is what an MCP client shows for the server.
    serverInfo: { name: "SEO Page Checker", version: "0.1.0" },
    // A short note the client can pass along to the person using it.
    instructions:
      "A teaching MCP server. Fetch any public web page and ask for its SEO foundation (inspect_page) or a readability check (check_readability).",
  },
);

/**
 * The friendly answer for a failed fetch. It is a normal tool result, not an
 * error — so the conversation with the client continues and the user can see
 * exactly what went wrong.
 */
function fetchFailure(
  result: Extract<FetchPageResult, { ok: false }>,
): { content: { type: "text"; text: string }[] } {
  const failure = { status: "fetch_failed", reason: result.reason } as Record<
    string,
    string
  >;
  if (result.detail !== undefined) failure.detail = result.detail;
  return {
    content: [{ type: "text", text: JSON.stringify(failure, null, 2) }],
  };
}

// The one export that makes this file a Vercel Function: a Web-standard
// handler. The `{ fetch }` shape means every HTTP method (GET and POST) is
// handled by this single function.
export default { fetch: handler };
