---
wiki-standard: v1
name: fetch-layer
description: "lib/fetch.ts: fetching politely and answering failures kindly — timeout, blocked, not-HTML, unreachable."
type: topic
sources:
  - url: file:lib/fetch.ts
    retrieved: 2026-08-01
  - url: file:lib/fetch.test.ts
    retrieved: 2026-08-01
  - url: file:CONTEXT.md
    retrieved: 2026-08-01
---

# Fetching a page, politely and safely

> lib/fetch.ts: fetching politely and answering failures kindly — timeout, blocked, not-HTML, unreachable.

## What this layer does

`lib/fetch.ts` is the one part of the repo that talks to the internet. Its header says it plainly: "Fetching a web page from the internet, politely and safely. This is the only file that touches the network." Everything else in the server receives HTML and never sees a network socket. This lets the tests replace only this step with a fake.

It does one job: take a URL and fetch the page. It returns either the page's HTML **or** a plain-language explanation of why it could not. A successful fetch returns the HTML plus the final URL after any redirects. A failed one returns a structured reason instead of a thrown error.

## The guardrails (politeness + safety)

A URL that someone pastes in can make the server wait forever, or point to a wrong address. So `lib/fetch.ts` sets a few limits before it makes a request:

- **http(s) only.** `validateUrl` is described in the code as "The one URL check this server needs: is it a real http(s) web address?" Anything else — `ftp://`, `file://`, or a string that is not a URL — is refused before any network request is made. A comment in `CONTEXT.md` spells out the shared rule: "Only `http://` and `https://` URLs are accepted; anything else is refused before any network request is made."
- **A 10-second timeout.** `const TIMEOUT_MS = 10_000;` with the comment "If the page keeps us waiting too long, abort the request." A slow page should never hang the whole server.
- **Who we say we are.** The server tells sites who it is with a user-agent. A user-agent is a text line that names the program making the request. The comment in the code says "Who we say we are when we ask a website for its page." So a site can see that a script is visiting, and not a browser.
- **HTML only.** The request says `accept: "text/html,application/xhtml+xml"`, and the answer is checked against `HTML_CONTENT_TYPES` — "Content types that mean 'this is a web page'." A PDF or an image is not a page this server can analyze.
- **A 5 MB cap.** A page is limited to 5 MB (megabytes). A bigger page fails with `page_too_large` instead of loading fully.
- **Redirects followed.** The code asks for `redirect: "follow"` with the comment "Follow redirects automatically; response.url is then the final URL." So when a page is actually at a different address, the report shows the final address.

## The friendly failure shape

When something goes wrong, `fetchPage` does not throw — it returns a structured result. The type in the code is:

```ts
| { ok: true; finalUrl: string; html: string }
| { ok: false; reason: FetchFailureReason; detail?: string }
```

The `detail` is optional and appears "where it helps" — for example the HTTP status code on an error. The server layer then wraps this in the answer you actually see, `{ status: "fetch_failed", reason, detail? }`.

## Each failure reason, in plain words

The code lists every reason it can report, each with a one-line plain-English comment:

- `malformed_url` — "not a URL at all"
- `unsupported_scheme` — "not http:// or https://"
- `timeout` — "the page took too long"
- `non_html_content_type` — "it answered, but with something other than a web page"
- `http_error` — "it answered with an error status (404, 500, ...)"
- `page_too_large` — "the page was bigger than 5 MB"
- `network_error` — "we could not reach it at all"

The tests prove each reason is used correctly. A PDF answer becomes `non_html_content_type`. A 404 becomes `http_error` with `detail: "404"`. An aborted request becomes `timeout`. An `ENOTFOUND` becomes `network_error` with the underlying message.

`ftp://` and `not a url` are refused before any request is made. The test even asserts the network was never called for those two.

## Why failures are answers, not errors

This is a deliberate design decision, not an accident. The header explains the reasoning: "When something goes wrong, this does NOT throw an error — it returns a friendly answer saying what happened. 'The page blocked us', 'that URL is not a web page', 'it took too long' are normal situations on the internet, and the tools answer them with a readable result instead of crashing." A thrown error would end the conversation and tell you nothing useful. A readable reason tells you the page blocked us, or the URL was wrong, and you can try something else. `CONTEXT.md` says the same thing in the shared vocabulary: failures "are answered with a friendly, structured result ... never an error that ends the conversation."

## A note on the full SSRF topic

There is a larger security topic around the simple guardrails here. SSRF is "a class of attack where a server is tricked into fetching addresses on a private network" (from `CONTEXT.md`). This server needs only the simple checks above. `CONTEXT.md` explains why: "This server relies on Vercel to protect it from that attack; we have not verified that protection ourselves. The code keeps only a scheme check and a timeout. A server on your own infrastructure would need stricter checks."

The full SSRF topic is beyond this wiki's scope. The point to remember is that the simple guardrails are a *choice*. They are safe only because the platform protects the server. We trust that protection without having verified it.

## The size cap

Pages have a size limit. The code sets `MAX_PAGE_BYTES = 5 * 1024 * 1024`, which is 5 MB (megabytes). A page bigger than that is too large to analyze. The server stops early and answers with `page_too_large`.

The check happens in two places. First, a page can tell its own size up front. That size lives in a header called `content-length`. If the declared size is over the cap, the server refuses before any part of the page is downloaded.

Second, a page may not say its size. The server reads the page in small chunks. It counts the bytes of every chunk. As soon as the total passes the cap, the server stops reading and answers `page_too_large`. This way a huge page never fills up the server's memory.

## Sources

- `file:lib/fetch.ts` — `fetchPage`, the guardrails, the failure reasons, the friendly-failure type.
- `file:lib/fetch.test.ts` — the fake-internet tests that prove every failure reason fires.
- `file:CONTEXT.md` — the shared vocabulary entries for fetch, fetch failure, timeout, and SSRF.

## Related

- [[request-flow]]
- [[streamable-http]]
- [[tests]]

## Summary

`lib/fetch.ts` is the server's only contact with the internet. It is polite and cautious: only real http(s) URLs, a 10-second timeout, clear user-agent, HTML only, redirects followed. When a page cannot be fetched, it returns a friendly structured reason. That reason is a malformed URL, unsupported scheme, timeout, not HTML, error status, or unreachable — never a crash.

A page over 5 MB gets the `page_too_large` reason. The download stops before the whole page loads.

Failures are answers, because "the page blocked us" is useful information that keeps the conversation going. The simple guardrails are safe only if the platform really protects the server from the deeper SSRF attack class. We trust that protection; we have not verified it ourselves.
