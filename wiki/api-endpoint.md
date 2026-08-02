---
wiki-standard: v1
name: api-endpoint
description: "api/mcp.ts: the whole server as one Vercel Function, and the `{ fetch: handler }` export that makes it work."
type: topic
sources:
  - url: file:api/mcp.ts
    retrieved: 2026-08-01
  - url: file:vercel.json
    retrieved: 2026-08-01
  - url: https://github.com/vercel/mcp-handler
    retrieved: 2026-08-01
  - url: https://vercel.com/docs/functions/functions-api-reference
    retrieved: 2026-08-01
---

# The whole server, in one file

> api/mcp.ts: the whole server as one Vercel Function, and the `{ fetch: handler }` export that makes it work.

## One file is the entire server

The first thing to know about `api/mcp.ts` is in its own first line. That line says: "The entire MCP server, in one file. This is what a tool like Claude Code talks to when you give it the server's URL." There is no web framework, no separate routing, and no build step. The only thing a client talks to is this single file. It declares the two tools and answers requests to run them.

## Declaring the two tools with `createMcpHandler`

The server is built on a package called `mcp-handler`. It is the official adapter, maintained by Vercel. An adapter is software that connects two systems. Its README describes it as "a framework-agnostic HTTP adapter for hosting Model Context Protocol (MCP) servers" that "turns an MCP server definition into a Web-standard `(Request) => Promise<Response>` handler".

The code builds the handler with `createMcpHandler((server) => { ... })`, and inside that callback each tool is declared with `server.registerTool`. Each registration has three parts:

1. **The name** — `"inspect_page"` or `"check_readability"` — what the client calls it.

2. **A metadata object** with `title`, `description`, and `inputSchema`. The description uses the words a person who uses the tool would say, not developer jargon. "Fetch a public web page and return its on-page SEO foundation as a structured snapshot: the Title, meta description, canonical, Open Graph tags, robots meta, heading outline (H1-H6), and image-alt coverage." The `inputSchema` declares a single argument, `url`: "The public URL of the page to inspect, e.g. https://example.com/about".

3. **The function that runs it** — fetch the page. If the fetch succeeds, run the analysis and return the answer as text content.

`mcp-handler`'s README shows the exact same shape with a `roll_dice` example. It uses `registerTool`, a metadata object with title/description/inputSchema, and an async callback returning `{ content: [...] }`. That is precisely the pattern `api/mcp.ts` follows for both tools.

## The `{ fetch: handler }` trick that plugs it into Vercel

The last three lines of the file do all the connection work:

```ts
// The one export that makes this file a Vercel Function: a Web-standard
// handler. The `{ fetch }` shape means every HTTP method (GET and POST) is
// handled by this single function.
export default { fetch: handler };
```

Two things make this work together:

- **The `api/` folder convention.** Vercel's Functions API reference states it plainly: "You can create a function in other frameworks or with no frameworks by defining your function in a file under `/api` in your project. Vercel will deploy any file in the `/api` directory as a function." Because this repo has an `api/mcp.ts`, Vercel turns it into a live endpoint at `/api/mcp` — which is exactly why the server's URL ends in `/api/mcp`.
- **The `{ fetch }` export.** The same Vercel page explains that Vercel Functions "also support the `fetch` Web Standard export ... It uses the Web Handlers syntax and allows you to handle all HTTP methods inside a single function." So one function handles every request shape an MCP client sends, with no memory of past requests.

`api/mcp.ts` itself explains this in its header: "Vercel sees a file in the api/ folder and turns it into a live internet endpoint at /api/mcp — no web framework, no build step, nothing else. The one export at the bottom is everything Vercel needs: a function that takes a web request and returns a web response."

The only other Vercel file is `vercel.json`, which sets the function's time budget:

```json
{
  "functions": {
    "api/mcp.ts": {
      "maxDuration": 300
    }
  }
}
```

`maxDuration` is, in Vercel's words, "the maximum duration in seconds that your function can run for" — here 300 seconds, far more than a page fetch needs. (The platform details live on [[vercel-functions]]; this page is about how the file fits together.)

## serverInfo and instructions: who the server says it is

`createMcpHandler` also receives two small pieces of identity:

```ts
serverInfo: { name: "SEO Page Checker", version: "0.1.0" },
instructions:
  "A teaching MCP server. Fetch any public web page and ask for its SEO foundation (inspect_page) or a readability check (check_readability).",
```

The code's comment explains their purpose. First is the server name. "This name and version is what an MCP client shows for the server." Second is a short note. "A short note the client can pass along to the person using it." When someone connects to the server, the client can display "SEO Page Checker" and surface the one-line explanation of what it does.

## The `fetchFailure` helper

When a fetch fails, the server answers with a helper. That helper returns a normal tool result — `{ status: "fetch_failed", reason, detail? }` — rather than an error. Its comment states why: "The friendly answer for a failed fetch. It is a normal tool result, not an error — so the conversation with the client continues and the user can see exactly what went wrong." The full explanation of why failures are answers is on [[fetch-layer]]. For this page, it matters as one more thing this one file does.

## Why the whole server fits in one file

The repo's README makes the design explicit: "The server is one file (`api/mcp.ts`); it does not sit inside a web framework. Vercel sees the file in its `api/` folder and turns it into a live internet endpoint. Everything else in the repo either helps that one file do its job (`lib/`) or proves it works (the tests)."

That is the result of the `{ fetch }` export plus the `api/` convention. The server has none of the extra code a web framework would require. The two tools are a few dozen lines, and the analysis is delegated to small `lib/` files. One person can read the whole file top to bottom. That is exactly the point of a teaching project.

`mcp-handler` is framework-agnostic, and that is what makes this possible. Its README notes that "`/api/mcp` is a convention, not a required path". The same handler could mount in Next.js, Nuxt, SvelteKit, or Hono. This repo chooses the no-framework option.

## Sources

- `file:api/mcp.ts` — the two `registerTool` calls, `serverInfo`/`instructions`, `fetchFailure`, and the `export default { fetch: handler }`.
- `file:vercel.json` — the `maxDuration` setting for the function.
- `https://github.com/vercel/mcp-handler` (retrieved 2026-08-01) — what `createMcpHandler` is and the `registerTool` shape.
- `https://vercel.com/docs/functions/functions-api-reference` (retrieved 2026-08-01) — the `api/` folder convention and the `fetch` Web Standard export.

## Related

- [[request-flow]]
- [[mcp]]
- [[streamable-http]]
- [[vercel-functions]]
- [[claude-code-mcp]]

## Summary

`api/mcp.ts` is the entire MCP server in one file: it declares the two tools with `registerTool`. Each tool has a name, a title/description/inputSchema, and the function that runs them. The file identifies itself via `serverInfo` and `instructions`, and answers failed fetches kindly via `fetchFailure`.

Two pieces of Vercel machinery make it a live endpoint: the `api/` folder convention turns `api/mcp.ts` into the URL `/api/mcp`. The `export default { fetch: handler }` means one function handles every HTTP method. Because the server needs no web framework, everything stays small enough to read in an afternoon.
