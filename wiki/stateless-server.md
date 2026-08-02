---
wiki-standard: v1
name: stateless-server
description: "Why this server keeps no memory between requests: no auth, no sessions, no conversation."
type: topic
sources:
  - url: https://modelcontextprotocol.io/docs/developers/architecture
    retrieved: 2026-08-01
  - url: https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http
    retrieved: 2026-08-01
  - url: https://modelcontextprotocol.io/specification/2025-06-18/basic/transports
    retrieved: 2026-08-01
  - url: https://vercel.com/docs/functions
    retrieved: 2026-08-01
  - url: file:api/mcp.ts
    retrieved: 2026-08-01
  - url: file:CONTEXT.md
    retrieved: 2026-08-01
  - url: file:README.md
    retrieved: 2026-08-01
---

# A stateless server: no memory between requests

> Why this server keeps no memory between requests: no auth, no sessions, no conversation.

## Stateless vs stateful, in plain words

Think of a **stateful** service as a shop that remembers you. You walk in, it knows your name, your last order, your preferences. It uses that memory to serve you better. That memory is the *state*.

A **stateless** service is the opposite: a counter where every visit starts completely fresh. You tell it exactly what you want, it gives it to you, and it remembers nothing about you afterwards. If you come back, you start over from the beginning.

This server is the second kind. The repo's `AGENTS.md` states it as a settled decision:

> "Stateless Streamable HTTP, no auth, no sessions, no SSE."

Its hosting platform is built the same way — each incoming request runs as its own fresh unit of work:

> "Vercel creates a new function invocation for each incoming request. If another request arrives soon after the previous one, Vercel reuses the same function instance to optimize performance and cost efficiency."

The server runs, answers, and is gone. Nothing about you or your request is kept for the next one.

## What "no auth" means — and why it is safe here

"Auth" (authentication) is the process of proving who you are before you are allowed in. Examples are a login, a password, and an API key. This server does none of that. The glossary states it directly:

> "It is **stateless**: every request is answered fresh, no login, no conversation remembered."

Usually a server without auth is a danger. Here it is safe for one reason, stated in the README:

> "**It only reads what is public.** No logins, no page source editing, no screenshots."

Both tools do exactly one thing: fetch a public web page and report on it. The shared input argument even says so — `api/mcp.ts` describes the URL as "The public URL of the page to inspect, e.g. https://example.com/about". A stranger with no login can ask the server to look at any *public* page, just as a browser can.

The server holds no private data, so it does not need a login. The MCP spec does recommend authentication for servers in general ("Servers **SHOULD** implement proper authentication for all connections"). But skipping it is a deliberate, reasonable tradeoff here, and the repo treats it as a settled decision.

## What the client sends each time

Because the server remembers nothing, every request must carry the *entire* ask. The current transport spec makes this explicit:

> "The client sends every JSON-RPC request or notification as its own HTTP POST."

Each POST is self-contained: the tool (`inspect_page` or `check_readability`) and the URL to run it on. Nothing is implied, nothing left over from a previous call. The client cannot say "now continue from the last request". There is no last request to remember. The server does not need one, because the tools' input is complete in a single message.

## How this shapes the design

Statelessness is not a problem to avoid; it is the reason the server can be as small as it is.

- **Each call fetches fresh.** Every request re-fetches the page over the internet. In `api/mcp.ts`, both tools begin the same way: `const page = await fetchPage(url)`. The answer is always current — nothing stale is stored or reused. The server cannot give yesterday's analysis because it has no memory of yesterday.
- **Nothing to maintain, nothing to expire.** With no sessions, there are no logins to time out, no stored conversations to clean up. Vercel describes the platform's response to quiet periods: "Vercel scales your functions down to zero when there are no incoming requests." When nobody is calling, the server simply doesn't exist as a running process.
- **Failures stay friendly.** There is no session to be "broken" by an error. When a fetch fails, `api/mcp.ts` returns a normal tool result — the header comment calls it "a normal tool result, not an error — so the conversation with the client continues and the user can see exactly what went wrong." Statelessness means the server can fail cleanly and take the next request as if nothing happened.
- **It deploys anywhere.** A server with no stored state has no database, no session store, no special runtime requirements — only a function that answers HTTP requests, which is exactly what Vercel runs. That is why this whole server fits in one readable file and is simple to host.

## Why this matters here

Every design decision on this page — no auth, no sessions, no memory — comes from one fact. The tools only read public pages. That constraint makes "stateless" not only possible but the *simplest* correct choice. It is also why a non-engineer can read the entire server in an afternoon.

## Sources

- `https://modelcontextprotocol.io/docs/developers/architecture` — the given URL for this topic returned 404 as of 2026-08-01; the content now lives under the specification URLs below.
- `https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http` — each request its own POST; sessions removed; the authentication recommendation.
- `https://modelcontextprotocol.io/specification/2025-06-18/basic/transports` — the optional `Mcp-Session-Id` mechanism this server never uses.
- `https://vercel.com/docs/functions` — how Vercel runs and scales each invocation.
- `file:api/mcp.ts` — the fresh `fetchPage` per call, the public-URL argument, and the friendly failure path.
- `file:CONTEXT.md`, `file:README.md` — the repo's own statements of statelessness and public-only reading.

## Related

- [[streamable-http]]
- [[mcp]]
- [[vercel-functions]]

## Summary

This server is stateless: it remembers nothing between requests — no auth, no sessions, no conversation. Each call arrives as a self-contained POST carrying the tool name and the URL. That is safe because the tools only read public pages, so there is nothing private behind a login to protect.

Every consequence follows from that. Results are fetched fresh each call, so there is nothing to expire or clean up. Failures return friendly results instead of breaking anything. The server deploys anywhere because it keeps no state at all.
