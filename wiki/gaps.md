---
wiki-standard: v1
name: gaps
description: "The gaps ledger — questions this wiki could not answer, so nobody searches for them a second time"
type: topic
---

# Gaps

Questions a wiki page could not answer, dated, so the gap is visible instead of hidden. Add an entry when a page hits a question it cannot ground; move it to `Resolved` when it is.

## Open

- **rate-limiting** — The public endpoint has no rate limiting. Nothing stops a caller from sending many requests quickly. Open question: is this acceptable for a teaching server, and how would one add limits? (2026-08-01)

- **mcp-protocol-revision** — The repo does not pin the exact MCP protocol revision served by mcp-handler@^2. The wiki could not ground whether the deployed server still answers GET or honours `Mcp-Session-Id`. (2026-08-01)

- **ssrf-wiki-page** — The wiki has no dedicated page on SSRF (server-side request forgery). `lib/fetch.ts` mentions it and `CONTEXT.md` defines it; a page would help a reader who wants to go deeper. (2026-08-01)

- **initialize-handshake-quote** — The claude-code-mcp page describes the `initialize` handshake from the repo's own summary, not from a fetched primary-source quote. (2026-08-01)

## Resolved

- **modelcontextprotocol-docs-404** — The URL `https://modelcontextprotocol.io/docs/developers/architecture` returned 404 on 2026-08-01. Pages were rewritten to use the modelcontextprotocol.io specification pages instead. (resolved 2026-08-01)
