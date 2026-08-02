---
wiki-standard: v1
name: seo-page-checker-wiki
description: Index of the SEO Page Checker wiki — the technologies in play, the repo's moving pieces, the platform it runs on, and the SEO domain it serves
type: topic
---

# SEO Page Checker — knowledge base

> A knowledge base for the teaching MCP server in this repo. Look up any part of the system: a concept, a file, a platform setting, an SEO field. Each page explains what it is, why it exists, and how it fits the whole. Start with [[request-flow]] to see how the server works, then follow the links to learn more. Sources trace to primary docs and to this repo's own files.

## The big ideas

- [[mcp]] — Model Context Protocol: the standard that lets an AI assistant call tools — a server publishes tools, a client calls them.
- [[streamable-http]] — How the client and server talk: one URL, ordinary POST/GET web requests, stateless, no sessions.
- [[json]] — The text format every message travels in: objects, arrays, strings, numbers — and how to read one.
- [[stateless-server]] — Why this server keeps no memory between requests: no auth, no sessions, no conversation.

## The web parts the tools read

- [[html-and-dom]] — How a web page is structured: tags forming a tree, <head> vs <body>, and how code reads it.
- [[jsdom]] — The library that turns a string of HTML into a DOM on a server, without opening a browser.
- [[the-dom-seam]] — Why the checks use an injected parser (lib/dom.ts) instead of calling jsdom directly: one seam, easy to test and swap.
- [[head-and-meta]] — The invisible parts search engines read: title, meta description, canonical, Open Graph tags, robots.

## The repo's moving pieces

- [[request-flow]] — One MCP call from start to finish: client → api/mcp.ts → fetch → analyze → the answer.
- [[fetch-layer]] — lib/fetch.ts: fetching politely and answering failures kindly — timeout, blocked, not-HTML, unreachable.
- [[head-snapshot]] — lib/headSnapshot.ts + lib/head.ts: turning fetched HTML into the inspect_page answer.
- [[readability-pipeline]] — lib/prose.ts → lib/segmentation.ts → lib/finders.ts: how a page's prose becomes readability findings.
- [[api-endpoint]] — api/mcp.ts: the whole server as one Vercel Function, and the `{ fetch: handler }` export that makes it work.
- [[tests]] — The tests: co-located, canned HTML, a fake internet, and the server test that talks to the real entry point.

## Run and deploy

- [[vercel-functions]] — What a Vercel Function is: any file in the api/ folder becomes a live endpoint; maxDuration and the limits that matter.
- [[git-import-and-ci]] — Deploying by connecting GitHub to Vercel, and the CI checks (typecheck + tests) that run on every push.
- [[typescript-and-node]] — The toolchain: TypeScript strict mode, Node.js, npm, package.json, and what typecheck and test actually do.
- [[claude-code-mcp]] — Connecting Claude Code to the server: claude mcp add --transport http, and how a client discovers the tools.

## The SEO domain

- [[seo-foundation]] — Why the head fields inspect_page reads matter to search engines: title, description, canonical, OG, robots, headings, alt
- [[readability-and-seo]] — Why sentence length and sentences per paragraph matter for readers and search engines
- [[prose]] — What counts as a page's writing: <p>, <li>, <blockquote> — and what deliberately doesn't

## Gaps

- [[gaps]] — The gaps ledger — questions this wiki could not answer, so nobody searches for them a second time

## Related

- [../CONTEXT.md](../CONTEXT.md) — the shared vocabulary glossary (the repo's always-read context doc)
- [../README.md](../README.md) — the tour: what the server does and how to read the code
