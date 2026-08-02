---
wiki-standard: v1
name: vercel-functions
description: "What a Vercel Function is: any file in the api/ folder becomes a live endpoint; maxDuration and the limits that matter."
type: topic
sources:
  - url: https://vercel.com/docs/functions
    retrieved: 2026-08-01
  - url: https://vercel.com/docs/functions/configuring-functions/duration
    retrieved: 2026-08-01
  - url: https://vercel.com/docs/functions/limitations
    retrieved: 2026-08-01
  - url: file:vercel.json
    retrieved: 2026-08-01
  - url: file:api/mcp.ts
    retrieved: 2026-08-01
---

# Vercel Functions

> The unit of computing this server runs on: a small piece of code Vercel runs for you on demand. No server of your own, and a time budget you set.

## What a Vercel Function is

The main benefit of Vercel is that you never manage a server yourself. A **Vercel Function** is the small piece of your code that Vercel runs when someone makes a web request. Vercel's docs put it plainly: "Vercel Functions handle each incoming request as a new invocation, scaling automatically so you don't need to manage servers."

Two consequences matter for a teaching project like this one:

- **It only runs when asked.** Vercel's docs say the platform "scales your functions down to zero when there are no incoming requests." No one is using your server? Vercel isn't running it, and it costs nothing.
- **One URL, one function.** A request to the function's URL triggers the code; the function answers with a web response. That is the entire contract this repo relies on.

## The api/ folder convention: a file becomes a URL

Vercel turns a file in the `api/` folder into a live internet endpoint. The URL is only `/api/` plus the file's name. So this repo's one file, `api/mcp.ts`, becomes the endpoint `/api/mcp`.

The file itself says this in its opening note: "Vercel sees a file in the api/ folder and turns it into a live internet endpoint at /api/mcp — no web framework, no build step, nothing else."

This is the single most important fact about how this repo is deployed. The whole server is one file sitting in the right folder. There is no app to start, no webserver to install, nothing else to configure. That is exactly why a non-technical person can deploy it from the README without help.

## The Web-standard handler: how the file "is" a function

A Vercel Function's only job is to receive a request and return a response. This repo uses the Web-standard `fetch` shape for that. The file's own comment at the bottom of `api/mcp.ts` explains that export: "The one export at the bottom is everything Vercel needs: a function that takes a web request and returns a web response." The export itself is:

```ts
export default { fetch: handler };
```

The comment continues: "The `{ fetch }` shape means every HTTP method (GET and POST) is handled by this single function." So the MCP `handler` becomes the whole function. Any request to `/api/mcp` lands on it. For a reader of this repo, that line is what turns the file into a live endpoint.

## The time budget: maxDuration in vercel.json

A function that runs forever would be dangerous. It could keep using resources without stopping. So Vercel caps how long one invocation may run. The docs: "The maximum duration configuration determines the longest time that a function can run," and "If a function runs for longer than its set maximum duration, Vercel will terminate it."

This repo declares its budget explicitly in `vercel.json`:

```json
{
  "functions": {
    "api/mcp.ts": {
      "maxDuration": 300
    }
  }
}
```

That is 300 seconds: five minutes. Why does a small server need five whole minutes? Because both tools work over the internet. Each one fetches a live web page first. Fetching can be slow: a heavy page, a slow host, a long redirect chain.

Cutting the run short mid-fetch would answer the user with an error instead of a result. Vercel's guidance says both: "Allow sufficient time for your function to complete its normal operations" and also "Set a reasonable limit to prevent abnormally long executions." Five minutes is the max this free plan allows (see below). So the repo asks for the full budget on purpose. The number in `vercel.json` records that decision in a form a machine can read.

## The free "Hobby" limits that matter

The repo deploys on Vercel's free **Hobby** plan. Most of the platform's limits are far above what this server needs. But three are worth knowing, because they define what the server can do:

- **Duration.** Per the limits docs, on Hobby the function duration is "300s default and maximum." So this repo's `maxDuration: 300` is the maximum allowed. A free account cannot ask for more.
- **Memory.** "Maximum memory — Hobby: 2 GB." Fetching and parsing a page's HTML uses part of that limit. A normal page stays far below it, but a very large page could come close.
- **Request/response body.** "The maximum payload size for the request body or the response body of a Vercel Function is 4.5 MB." The requests this server gets are tiny (only a URL). So this limit is a fact of the platform, not a problem for this server. But it is the reason an MCP answer cannot be many megabytes in size.

Two other limits are far above what this server needs. A function's uncompressed bundle (code plus libraries) can be up to 250 MB. This whole server is only a few hundred kilobytes. The number of files a function can use at once (file descriptors) is capped at 1,024. This server fetches one page at a time, so it never comes near that limit.

## Fluid compute

New Vercel projects get **fluid compute**, a recent billing/runtime model. An older model reserved a whole instance for one request. Fluid compute lets several invocations share an instance. It only bills for the CPU you actively use. Vercel's description: "By allowing concurrent execution within the same instance (and so using idle time for compute), fluid compute reduces cold starts, lowers latency, and saves on compute costs."

Why mention it here? Because most of this server's work is *waiting* — waiting on the internet to return a page. Fluid compute is designed for exactly that. A function that is mostly idle costs next to nothing. That is part of why a free personal deployment of this server is genuinely free in practice.

## What this page deliberately leaves out

Vercel is a big platform. This page only covers the *one* product this repo uses. It does not cover Vercel's other offerings — Next.js, static sites, storage, edge networks, databases. None of those appear anywhere in this repo.

If you read a Vercel doc that talks about "projects" and "frameworks," it is describing those other products. This server only uses the single-function setup described above.

## Sources

- https://vercel.com/docs/functions (retrieved 2026-08-01) — what Vercel Functions are, scaling, fluid compute
- https://vercel.com/docs/functions/configuring-functions/duration (retrieved 2026-08-01) — maxDuration, defaults and maxima, the Hobby 300s table
- https://vercel.com/docs/functions/limitations (retrieved 2026-08-01) — memory, body size, bundle size, file-descriptor limits
- `file:vercel.json` (repo, retrieved 2026-08-01) — the `functions` / `maxDuration` setting quoted above
- `file:api/mcp.ts` (repo, retrieved 2026-08-01) — the api/ → URL convention and the `{ fetch: handler }` export

## Related

- [[api-endpoint]] — the same one file seen from inside: how the handler and the two tools are wired
- [[git-import-and-ci]] — how the repo gets onto Vercel in the first place, and what checks run before each deploy
- [[streamable-http]] — what the "web request / web response" contract actually looks like at the protocol level
- [[typescript-and-node]] — the language and runtime the function is written in

## Summary

A Vercel Function is a small piece of code that Vercel runs on demand when its URL is requested. You manage no server. It scales to zero when idle.

In this repo, the whole MCP server is exactly one such function. `api/mcp.ts` becomes the live endpoint `/api/mcp`. The single `{ fetch: handler }` export makes the file a function.

Each tool must fetch a whole web page before it can answer. So `vercel.json` declares a five-minute budget (`maxDuration: 300`). That is also the maximum the free Hobby plan allows. Knowing the one-folder, one-file, one-budget shape of this is most of what "running and deploying" means here.
