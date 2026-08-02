---
wiki-standard: v1
name: claude-code-mcp
description: "Connecting Claude Code to the server: claude mcp add --transport http, and how a client discovers the tools."
type: topic
sources:
  - url: https://code.claude.com/docs/en/mcp
    retrieved: 2026-08-01
  - url: https://github.com/vercel/mcp-handler
    retrieved: 2026-08-01
  - url: file:README.md
    retrieved: 2026-08-01
---

# Claude Code MCP

> How a human actually uses this server: one command points Claude Code at the server's URL. From then on Claude Code sees the two tools. It can run them on any page you ask about.

## What Claude Code is

**Claude Code** is a coding assistant that runs on your computer and talks to you in a terminal. What matters for this wiki is not what code it writes. What matters is what it lets you do: connect to an MCP server and use its tools. The README describes the arrangement plainly: "MCP ('Model Context Protocol') is a standard way for an AI assistant to use tools. A 'server' like this one publishes tools and answers requests to run them. Claude Code connects to this server's URL and sees two tools. It can run either one on any web page you ask about."

So Claude Code plays the role of the **client** from the [[mcp]] page. It is the assistant that asks the server for its tool list. Then it asks the server to run a tool. You, in the middle, simply ask for a check in ordinary language.

## The connect command

Claude Code's official docs say that, of the ways to attach a server, "HTTP servers are the recommended option for connecting to remote MCP servers. This is the most widely supported transport for cloud-based services." The command this repo uses is:

```bash
claude mcp add --transport http seo-page-checker http://localhost:3000/api/mcp
```

Reading it left to right, in plain English:

- `claude mcp add` — "register a new MCP server with Claude Code."
- `--transport http` — "talk to it over ordinary web requests," the same `http`/`streamable-http` transport described on the [[streamable-http]] page.
- `seo-page-checker` — the name you give the server; it is what shows up in Claude Code's lists.
- `http://localhost:3000/api/mcp` — the server's URL. `localhost` means "the server running on this computer," and `/api/mcp` is the endpoint created by [[vercel-functions]]' api/ folder rule.

The same command, with the live URL swapped in, connects to the deployed server instead:

```bash
claude mcp add --transport http seo-page-checker https://seo-page-checker.vercel.app/api/mcp
```

How do you know it worked? Claude Code's docs explain: "`claude mcp add` confirms a successful add by printing an `Added ...` line, which means the configuration was written." After that, the `/mcp` menu shows the server with a health status. The status can be `✔ Connected`, for example. The docs list examples like "`✔ Connected`, `! Needs authentication`, or `✘ Failed to connect`."

## How the client discovers the tools

Once connected, how does Claude Code know the server has two tools and what they do? It asks. The conversation is a short sequence of requests. The repo's `api/mcp.ts` header gives the plain-English version: Claude Code sends "what tools do you have?" then "run check_readability on https://example.com". The protocol names for those moments are:

- **`initialize`** — the greeting. The client announces itself and the server replies with its name and version (this server answers as "SEO Page Checker"). The connection is set up; no tools are used yet.
- **`tools/list`** — the "what tools do you have?" request. Claude Code's docs call these "capability discovery requests that run after a successful connection, such as `tools/list`, `prompts/list`, and `resources/list`." The server answers with its two tools, `inspect_page(url)` and `check_readability(url)`, each with a description written in SEO language. That is why the human doesn't need to remember syntax: the descriptions come with the tools.
- **`tools/call`** — the "run this tool on this page" request. Claude Code sends the tool's name and the URL you asked about; the server fetches the page and returns the structured answer.

None of this requires you to know the requests by name. In practice, you connect once with the command above. After that, you can simply say, for example, "Run `check_readability` on https://example.com". This is the README's own example. The discovery steps above happen automatically in between.

## Local vs deployed: which URL to use

There are two ways to have a running copy of this server. The only difference from your side is the URL:

- **Local** — run `npm run dev` (see [[typescript-and-node]]) and the server lives at `http://localhost:3000/api/mcp`. `localhost` means only your own computer can reach it, so it is the safe way to experiment. The README notes the tests are "the no-login way to run the code," so for a quick check you do not even need the local server running.
- **Deployed** — after a [[git-import-and-ci]] deploy, the server lives at the stable `https://<your-project>.vercel.app/api/mcp`, reachable from anywhere on the internet. This is the URL to put in the command when you want a server that does not depend on your computer being on.

The README documents both. The "Try it in Claude Code" section shows the local `localhost` command. The deploy section's final step shows the same command against the live URL.

## Why this connection "just works"

The pairing between Claude Code and this server is not a coincidence. The server is built on the exact adapter Vercel publishes for this purpose. The `mcp-handler` package describes itself as "A Vercel adapter for the Model Context Protocol (MCP), enabling real-time communication between your applications and AI models."

Its own README shows the same shape this repo uses: a client that "supports Streamable HTTP" connects "directly" with a plain URL entry. So the whole connect experience works because both sides use the same standard transport. One `claude mcp add` command is enough, and the tools appear.

## Sources

- https://code.claude.com/docs/en/mcp (retrieved 2026-08-01) — HTTP transport recommendation, `claude mcp add`, health statuses, `tools/list`
- https://github.com/vercel/mcp-handler (retrieved 2026-08-01) — the adapter this server is built on, and its direct-connect pattern
- `file:README.md` (repo, retrieved 2026-08-01) — the "Try it in Claude Code" and deploy sections with both connect commands

## Related

- [[mcp]] — the protocol underneath: what a server, a client, and a tool are
- [[streamable-http]] — the transport the `--transport http` flag selects
- [[api-endpoint]] — the `/api/mcp` endpoint Claude Code connects to
- [[request-flow]] — what happens on the server side, from the greeting to the tool's answer

## Summary

Claude Code is the client that lets a person use this server. One command, `claude mcp add --transport http <name> <url>`, registers the server, and the tools appear in the conversation. The client asks for the tool list (`tools/list`) and runs a tool by name (`tools/call`). The tool descriptions come with the server, so you never have to remember syntax. The only real choice is the URL, and the README documents both, showing `localhost` or the live `https://...vercel.app` URL.
