---
wiki-standard: v1
name: tests
description: "The tests: co-located, canned HTML, a fake internet, and the server test that talks to the real entry point."
type: topic
sources:
  - url: file:api/mcp.test.ts
    retrieved: 2026-08-01
  - url: file:lib/fetch.test.ts
    retrieved: 2026-08-01
  - url: file:lib/analyze.test.ts
    retrieved: 2026-08-01
  - url: file:README.md
    retrieved: 2026-08-01
  - url: https://vitest.dev/
    retrieved: 2026-08-01
---

# How we know the code works

> The tests: co-located, canned HTML, a fake internet, and the server test that talks to the real entry point.

## Why tests exist at all

This repo is a teaching project, so tests are not a formality. They are how we know every claim the wiki makes is true. A test is a small program that feeds the code a pretend input and checks the pretend output. This way we prove the code behaves without touching the real internet. `CONTEXT.md` defines it in the shared vocabulary: "a small program that feeds code a pretend input and checks the output, so we can prove the code works without touching the internet."

The README makes the whole philosophy plain. It says: "The tests never touch the internet — they use pretend pages, so they are fast and dependable." That single decision makes the tests the quickest and most trustworthy way to run this code. The README even calls `npm test` "the quickest way to know everything works".

## Co-location: a test sits beside its code

Each test file sits next to the file it tests, and its name says so. The README explains: "The tests sit next to the code they test (a file named `lib/finders.test.ts` tests `lib/finders.ts`)." Open the `lib/` folder. You see the pairs: `finders.ts` next to `finders.test.ts`, `fetch.ts` next to `fetch.test.ts`, `headSnapshot.ts` next to `headSnapshot.test.ts`. There is no separate "test folder" to search. The test for any file is right beside it.

## The pretend-page trick: canned HTML

The analysis code never sees the real internet. Instead, tests build small pages of HTML by hand — "canned HTML" — and feed them straight into the pure functions. `lib/analyze.test.ts` calls itself "The end-to-end test: feed one page of HTML into analyzePage and check that BOTH tools answer correctly from it. This is the test that proves the whole pipeline holds together — no network, just a pretend page."

The pretend page is a string of HTML in the test file, like this one from `lib/analyze.test.ts`:

```html
<h1>Our widgets</h1>
<p>Widgets are great and this sentence is honestly far too long for its
   own good and keeps going well beyond twenty words so the finder has no
   choice but to flag it.</p>
<img src="/logo.png" alt="Widgets Ltd logo">
```

The test then checks both answers from the pretend page. `result.head.title` is "Widgets Ltd". The heading outline has one h1. The image has alt. The readability findings flag exactly that one over-long sentence.

The head snapshot tests follow the same pattern. They feed small pages to check title/meta/canonical/og/headings/alt. A dedicated test checks that an empty page "reports empty strings and zero counts when nothing is present".

## The fake-internet trick for fetch tests

The one file that genuinely touches the network is `lib/fetch.ts` — so its tests swap the internet out. The test file `lib/fetch.test.ts` describes the setup: "Each test swaps the real internet for a fake one, so we can prove the friendly-failure answers work without ever making a real request."

The swap replaces the global `fetch` function with a fake one. The fake one answers from canned data instead of the network. The tests then exercise every failure path. A PDF content-type becomes `non_html_content_type`, and a 404 status becomes `http_error` with `detail: "404"`. An aborted request becomes `timeout`.

An `ENOTFOUND` becomes `network_error`. The test for non-http(s) URLs even asserts the fake fetch was *never called*. That proves bad URLs are refused before any request happens.

## The server test that talks to the real entry point

Most tests call a single function. One is different, and it is the most important. `api/mcp.test.ts` is "The 'does the whole server answer?' test. Instead of hitting the real internet or deploying, it imports the actual server from api/mcp.ts and talks to it directly, the same way an MCP client would: send a request in, read the answer out."

The README underlines why this one matters: "`api/mcp.test.ts` talks to the *actual server file* the way a real client would, with the internet swapped for a pretend page. It is how we know the whole thing answers before it is ever deployed." It sends the two real MCP messages — `tools/list` and `tools/call`. It checks the real answers come back. The tool list advertises exactly `["inspect_page", "check_readability"]`. `inspect_page` on a pretend page returns a snapshot whose title is "Pretend Ltd". A broken fetch returns `status: "fetch_failed"` with `reason: "network_error"` as a normal result, not an error.

The server answers in a streaming format. The test's own header explains how it copes: "The server answers in a format called Server-Sent Events — a stream of lines, each 'data: ...' line carrying one message. The tiny helper at the bottom of this file turns that stream back into plain JSON so the tests can read it like normal objects." (That streaming format is the [[streamable-http]] transport.)

## How to run them, and the CI gate

Running everything is one command, wired in `package.json`:

```bash
npm test        # runs vitest (the test runner)
npm run typecheck   # the type check
```

Vitest is the test framework — its own site calls it a "Next Generation Testing Framework", "A Vite-native testing framework. It's fast!", and it is free and open source. The README explains the routine: "`npm test` runs them all; `npm run typecheck` runs the type checker. GitHub runs both on every push." That last part is the CI gate ([[git-import-and-ci]]). The GitHub Actions workflow runs typecheck and test every time code is pushed. That is why "a broken change never reaches the live server". There is no separate build step to worry about — the README notes "Vercel compiles the one function itself when it deploys, so the tests and type check are all CI needs."

## Sources

- `file:api/mcp.test.ts` — the whole-server test: `tools/list`, `tools/call`, the failed-fetch answer.
- `file:lib/fetch.test.ts` — the fake-internet tests for every fetch failure reason.
- `file:lib/analyze.test.ts` — the end-to-end test proving both tools answer from one page.
- `file:README.md` — how the tests sit next to the code and what `npm test` / CI do.
- `https://vitest.dev/` (retrieved 2026-08-01) — what the test framework is.

## Related

- [[request-flow]]
- [[fetch-layer]]
- [[readability-pipeline]]
- [[git-import-and-ci]]

## Summary

The tests are small programs that feed the code pretend inputs and check the outputs. So the whole repo is provable without ever touching the internet. Each test file sits beside the code it tests. Analysis tests use hand-written pages of HTML. The fetch tests swap the real internet for a fake one to prove every friendly-failure path.

The most important test is `api/mcp.test.ts`. It talks to the actual server file the way a real client would. This is why we know the whole server answers before it is ever deployed. One command (`npm test`) runs them all. GitHub runs them on every push, so a broken change never reaches the live server.
