---
wiki-standard: v1
name: mcp
description: "Model Context Protocol: the standard that lets an AI assistant call tools — a server publishes tools, a client calls them."
type: topic
sources:
  - url: https://modelcontextprotocol.io/
    retrieved: 2026-08-01
  - url: https://modelcontextprotocol.io/specification/2025-06-18/server/tools
    retrieved: 2026-08-01
  - url: https://github.com/vercel/mcp-handler
    retrieved: 2026-08-01
  - url: file:api/mcp.ts
    retrieved: 2026-08-01
  - url: file:CONTEXT.md
    retrieved: 2026-08-01
  - url: file:README.md
    retrieved: 2026-08-01
---

# The Model Context Protocol (MCP)

> Model Context Protocol: the standard that lets an AI assistant call tools — a server publishes tools, a client calls them.

## What MCP is and why it exists

MCP stands for "Model Context Protocol". The official site describes it in one line:

> "MCP (Model Context Protocol) is an open-source standard for connecting AI applications to external systems."

The same page explains MCP with a simple comparison — think of MCP like a USB-C port:

> "Think of MCP like a USB-C port for AI applications. Just as USB-C provides a standardized way to connect electronic devices, MCP provides a standardized way to connect AI applications to external systems."

Before MCP, every AI assistant had to connect to every tool it used in a custom way. MCP makes that connection standard: the assistant speaks one protocol, and any program that follows the protocol can connect. This repo is exactly that program. The README says it directly:

> "MCP ("Model Context Protocol") is a standard way for an AI assistant to use tools. A "server" like this one publishes tools and answers requests to run them."

## The server/client split

Every MCP setup has two sides. The **client** is the AI assistant that asks for things; the **server** is the program that does the work. This repo's glossary states the terms and fixes their meaning:

> "MCP (Model Context Protocol) — the standard way an AI assistant asks a program to do something. The assistant is the **client**; the program that does the work is the **server**."

In this project, Claude Code is the client and this repository is the server. The server's opening comment in `api/mcp.ts` says the same thing: "A server like this one publishes a list of tools and answers requests to run them."

## What a "tool" is

A **tool** is one named thing the server knows how to do — one action it can be asked to perform. The MCP spec defines it precisely:

> "Each tool is uniquely identified by a name and includes metadata describing its schema."

So a tool has a name and a plain-English description of what it does. It also has a description of what it needs as input. Tools are meant to be discovered and chosen by the AI model, not fixed in advance by a person:

> "Tools in MCP are designed to be **model-controlled**, meaning that the language model can discover and invoke tools automatically based on its contextual understanding and the user's prompts."

In everyday terms: a tool is a well-labelled button. The assistant reads the label and decides whether the button matches what the user asked. Then it presses it, passing in whatever the label says it needs.

## This repo's two tools

This server publishes exactly two tools, both registered in `api/mcp.ts`:

- **`inspect_page(url)`** — its description: "Fetch a public web page and return its on-page SEO foundation as a structured snapshot: the Title, meta description, canonical, Open Graph tags, robots meta, heading outline (H1-H6), and image-alt coverage."
- **`check_readability(url)`** — its description: "Fetch a public web page and run the readability finders over its body prose — sentence length and sentences per paragraph — returning each offending sentence or paragraph, located and measured."

Both take the same single input, a `url`, described in the client's own vocabulary: "The public URL of the page to inspect, e.g. https://example.com/about". The naming is a deliberate choice. The repo's `AGENTS.md` insists tool names and descriptions be in SEO vocabulary, "not developer vocabulary ("meta description", not "og:meta extraction pipeline")". The person using the assistant knows immediately what each tool does.

## What a client sees: the tools/list conversation

When a client connects, its first question is "what tools do you have?" The spec names this request `tools/list`:

> "To discover available tools, clients send a `tools/list` request."

The spec shows the shape of the answer using a `get_weather` example:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "tools": [
      {
        "name": "get_weather",
        "title": "Weather Information Provider",
        "description": "Get current weather information for a location",
        "inputSchema": {
          "type": "object",
          "properties": {
            "location": {
              "type": "string",
              "description": "City name or zip code"
            }
          },
          "required": ["location"]
        }
      }
    ],
    "nextCursor": "next-page-cursor"
  }
}
```

Ask the same question of *this* server. The answer lists the two tools above instead of `get_weather`. Each has its name, title, description, and `url` argument. The server even names itself for the client, in `api/mcp.ts`:

```ts
serverInfo: { name: "SEO Page Checker", version: "0.1.0" },
```

That name and version are what the assistant shows to the person using it. Once the client has the list, it can invoke a tool. The spec calls that message `tools/call`. That is how "run `check_readability` on https://example.com" becomes an actual request to this server.

## Why this matters here

Every SEO question this whole project answers is delivered through this one mechanism. The head snapshot and the readability check are both delivered this way. A server publishes two tools, and a client calls them. The rest of this wiki is about what happens inside those calls.

## Sources

- `https://modelcontextprotocol.io/` — the definition of MCP and the USB-C analogy.
- `https://modelcontextprotocol.io/specification/2025-06-18/server/tools` — what a tool is, `tools/list`, `tools/call`, and the `get_weather` example.
- `https://github.com/vercel/mcp-handler` — the package this server is built on ("A Vercel adapter for the Model Context Protocol (MCP)").
- `file:api/mcp.ts` — the two registered tools and the `serverInfo` block.
- `file:CONTEXT.md`, `file:README.md` — the shared vocabulary for client/server and tool.

## Related

- [[streamable-http]]
- [[json]]
- [[api-endpoint]]
- [[claude-code-mcp]]
- [[request-flow]]

## Summary

MCP is the open standard that lets an AI assistant call tools. A server publishes a list of tools, and a client discovers and calls them, all through one protocol.

The client is the assistant that asks, the server is the program that works — here, Claude Code and this repo. A tool is a named action with a plain-English description and a description of its input. This server publishes two of them, `inspect_page` and `check_readability`, and introduces itself to clients as "SEO Page Checker 0.1.0". Everything after this page is about how those two calls actually run.
