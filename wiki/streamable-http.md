---
wiki-standard: v1
name: streamable-http
description: "How the client and server talk: one URL, ordinary POST/GET web requests, stateless, no sessions."
type: topic
sources:
  - url: https://modelcontextprotocol.io/docs/developers/architecture
    retrieved: 2026-08-01
  - url: https://modelcontextprotocol.io/specification/2025-06-18/basic/transports
    retrieved: 2026-08-01
  - url: https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http
    retrieved: 2026-08-01
  - url: https://github.com/vercel/mcp-handler
    retrieved: 2026-08-01
  - url: file:api/mcp.ts
    retrieved: 2026-08-01
  - url: file:CONTEXT.md
    retrieved: 2026-08-01
---

# Streamable HTTP: how the server and client talk

> How the client and server talk: one URL, ordinary POST/GET web requests, stateless, no sessions.

## One URL, ordinary web requests

The client and server hold their whole conversation over one web address. The MCP specification calls this address the "MCP endpoint" and is firm about there being exactly one:

> "The server **MUST** provide a single HTTP endpoint path (hereafter referred to as the **MCP endpoint**) that supports both POST and GET methods."

The transport itself uses the ordinary web requests your browser makes every day:

> "This transport uses HTTP POST and GET requests."

For this repo, that one endpoint is `api/mcp.ts` — locally `http://localhost:3000/api/mcp`, and on the live deployment something like `https://seo-page-checker.vercel.app/api/mcp`. The server file is built on `mcp-handler`, "a Vercel adapter for the Model Context Protocol (MCP)". There is no separate streaming server, no custom protocol, no socket machinery. There is only a URL that both sides POST to and read from.

## POST a request, get JSON back

Every message from the client is a fresh HTTP POST to that one URL:

> "The client sends every JSON-RPC request or notification as its own HTTP POST."

And the server answers each request either as a single JSON object or as a stream of small pieces:

> "The server answers each request with either a single JSON object or a Server-Sent Events (SSE) stream scoped to that request, carrying request-related notifications followed by the final response."

In the simplest case — the one this server uses — the client POSTs a small JSON message ("here is a request to run `check_readability` on this URL"). The server POSTs back a single JSON object: the answer. The messages themselves are the `tools/list` and `tools/call` messages described in [[mcp]]. The words they travel in are described in [[json]]. The transport is only *how* they get from one side to the other.

## The stream option — and why this server doesn't use it

The spec says SSE streaming is optional:

> "Server can optionally make use of [Server-Sent Events](https://en.wikipedia.org/wiki/Server-sent_events) (SSE) to stream multiple server messages."

SSE would help if a tool produced a slow stream of results. Progress updates and partial answers are what the client should see before the final answer arrives. This server has no such thing to say. Both tools finish their work — fetch the page, run the analysis — and return one complete answer. It is delivered in `api/mcp.ts` as a single text block:

```ts
return {
  content: [{ type: "text", text: JSON.stringify(head, null, 2) }],
};
```

One request, one JSON answer, conversation over. Because the server sends everything in one answer, there is no SSE endpoint here. The current revision of the spec has even removed the GET stream endpoint entirely ("Removal of the GET stream endpoint."). So the single endpoint this file exposes is all a modern client needs.

## Stateless, no sessions

"Streamable HTTP" does not require the server to remember anything between requests. The spec offers session IDs only as an option, and only for servers that want to keep state:

> "A server using the Streamable HTTP transport **MAY** assign a session ID at initialization time, by including it in an `Mcp-Session-Id` header on the HTTP response containing the `InitializeResult`."

"MAY" — not "must". This server never takes that option. Its glossary states the commitment plainly:

> "**Streamable HTTP** — the way the client and server talk: ordinary web requests (`POST`/`GET`) over HTTPS. No other machinery needed."

and

> "It is **stateless**: every request is answered fresh, no login, no conversation remembered."

Each POST stands completely on its own: the request carries everything the server needs. The server answers, and nothing is kept for next time. The current spec revision makes this point clear by removing protocol-level sessions from the transport ("Removal of protocol-level sessions."). What that design gives us — and why it is safe with no login — is the subject of [[stateless-server]].

## Why this matters here

Because the transport is only ordinary web requests to a single URL, the whole server fits in one readable file. It deploys on any platform that serves HTTP. Vercel turns the `api/` folder into a live endpoint, and that is all that deployment involves. There is no session store to configure, no second server to run, no long-lived connection to maintain. The simplicity of "one URL, POST in, JSON back" is exactly why this teaching server can be read top to bottom in an afternoon.

## Sources

- `https://modelcontextprotocol.io/docs/developers/architecture` — the given URL for this topic returned 404 as of 2026-08-01; the content now lives under the specification URLs below.
- `https://modelcontextprotocol.io/specification/2025-06-18/basic/transports` — the Streamable HTTP transport rules: one endpoint, POST/GET, optional SSE, optional sessions.
- `https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http` — the current revision: each request its own POST, GET stream and sessions removed.
- `https://github.com/vercel/mcp-handler` — the adapter package this server uses.
- `file:api/mcp.ts` — the single endpoint and the one-JSON-object answers.
- `file:CONTEXT.md` — the repo's own definition of Streamable HTTP and statelessness.

## Related

- [[mcp]]
- [[stateless-server]]
- [[api-endpoint]]

## Summary

Streamable HTTP is the transport: the client and server talk over ordinary web requests to a single URL. The client POSTs each message, and the server answers with one JSON object (or an optional SSE stream). This server never streams, because both tools return one complete answer. So it exposes exactly one endpoint and takes the stateless path: no login, nothing remembered. That one-URL, POST-in/JSON-out shape is what lets the entire server fit in one readable file.
