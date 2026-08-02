---
wiki-standard: v1
name: request-flow
description: "One MCP call from start to finish: client → api/mcp.ts → fetch → analyze → the answer."
type: topic
sources:
  - url: file:api/mcp.ts
    retrieved: 2026-08-01
  - url: file:lib/analyze.ts
    retrieved: 2026-08-01
  - url: file:lib/fetch.ts
    retrieved: 2026-08-01
  - url: https://github.com/vercel/mcp-handler
    retrieved: 2026-08-01
---

# One request, end to end

> One MCP call from start to finish: client → api/mcp.ts → fetch → analyze → the answer.

## The full flow in one diagram

```
You ask for a check on a page
        │
        ▼
1. The client (e.g. Claude Code) asks the server "what tools do you have?"
        │
        ▼
2. api/mcp.ts answers with the two tools: inspect_page and check_readability
        │
        ▼
3. The client calls one tool: "run inspect_page on https://example.com"
        │
        ▼
4. lib/fetch.ts fetches the page over the internet
        │
        ▼
5. lib/analyze.ts reads the fetched HTML with both tools at once
        │
        ▼
6. The answer goes back to the client, which shows it to you
```

Every check follows this same path. The two tools share every step except the last. The answers differ: `inspect_page` returns the SEO snapshot, and `check_readability` returns the readability findings.

## Step by step

### 1. The client introduces itself

When Claude Code connects to this server and you ask about a page, it first asks what tools exist. The header of `api/mcp.ts` describes the whole conversation: "Claude Code sends: 'what tools do you have?' then 'run check_readability on https://example.com'. This file handles both."

### 2. The entry point: api/mcp.ts

`api/mcp.ts` is the entire MCP server — "The entire MCP server, in one file. This is what a tool like Claude Code talks to when you give it the server's URL." It publishes the tool list and answers requests to run tools. It is also a Vercel Function, which gives it an address on the internet (more on that in [[api-endpoint]]).

### 3. The tool is called

The client sends one request: run one tool, with the URL as the argument. Both tools share the same single argument, described in `api/mcp.ts` as "The public URL of the page to inspect, e.g. https://example.com/about". Each tool's description tells the client what it does — for example `check_readability` is described as "Fetch a public web page and run the readability finders over its body prose — sentence length and sentences per paragraph — returning each offending sentence or paragraph, located and measured."

### 4. Fetching the page (lib/fetch.ts)

Both tools do the exact same first step. From the header of `api/mcp.ts`: "The real work is in lib/: each tool fetches the page (lib/fetch.ts), then gives the HTML to lib/analyze.ts, which produces the answer." `lib/fetch.ts` is "the only file that touches the network". It returns the page's HTML and the final URL after any redirects. When the page cannot be fetched, it returns a friendly explanation of why. That failure path has its own page: [[fetch-layer]].

### 5. Analyzing the HTML (lib/analyze.ts)

After the fetch, the server passes the HTML to `lib/analyze.ts`, whose header calls it "the single place that runs BOTH tools against a page's HTML". One function, `analyzePage`, returns both answers side by side — the head snapshot and the readability findings — so "'feed it a page, get both answers' is a single, testable idea instead of being spread across the server wiring". The server then keeps whichever one the client asked for.

### 6. The answer goes back

The chosen answer is turned into text (JSON, formatted to be readable) and returned as the tool's `content`. The client shows it to you in the conversation. This is the shape you read — a structured snapshot for `inspect_page`, a list of findings for `check_readability`.

## What happens when the fetch fails

When `fetchPage` returns a failure, the server does not stop, and it does not throw an error. It calls a helper named `fetchFailure`. The helper returns a normal tool result with `status: "fetch_failed"`, the reason, and a detail where it helps.

The `api/mcp.ts` comment says why. "It is a normal tool result, not an error — so the conversation with the client continues and the user can see exactly what went wrong." A page that blocks you, times out, or cannot be reached is an **answer**, not a crash. You can read why and try another page.

## Why this ordering matters here

The ordering is deliberate, and it explains the repo layout. Each step is one small file with one job — `api/mcp.ts` (the entry point), `lib/fetch.ts` (the network), `lib/analyze.ts` (the analysis). That separation lets the tests run every step with a fake page instead of the internet. Step 4 is a self-contained function. The tests can replace it, and the rest of the pipeline behaves identically (see [[tests]]).

## Sources

- `file:api/mcp.ts` — the server: the two tool definitions, the fetch-then-analyze wiring, the `fetchFailure` helper, the export.
- `file:lib/analyze.ts` — `analyzePage`, the single place both tools' answers are built.
- `file:lib/fetch.ts` — `fetchPage`, the network step with its friendly failures.
- `https://github.com/vercel/mcp-handler` (retrieved 2026-08-01) — the package that turns a tool list into a web handler.

## Related

- [[api-endpoint]]
- [[fetch-layer]]
- [[head-snapshot]]
- [[readability-pipeline]]
- [[tests]]

## Summary

One check follows a fixed order: the client asks what tools exist and calls one tool with a URL. Then `lib/fetch.ts` fetches the page, `lib/analyze.ts` runs both tools, and the chosen answer comes back as readable text. Both tools share every step except the final one, which is why the server stays small. A failed fetch does not stop the conversation. It becomes a normal, readable answer explaining what went wrong, so the conversation keeps going.
