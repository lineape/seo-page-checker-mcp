# AGENTS.md — instructions for any coding agent working in this repo

This is a **teaching repository**. Its audience is one person: a non-technical
SEO specialist. She will read the entire repo from start to finish and explain
it to her employer. Every decision in this file exists to protect that.

## The one rule that overrides everything

**All code and all comments are written for the consumption of a non-technical
reader.**

- Every file opens with a plain-English header: *what this file is and why it
  exists.*
- Tricky lines get a "what this line does" comment in plain language.
- Favor readable over idiomatic. Small file count beats elegance.
- When a tradeoff pits "how a senior dev would write it" against "how a
  non-coder can understand it," the non-coder wins.

This is a deliberate inversion of the usual "no narration comments" standard.
Do not strip or "clean up" the explanatory comments — they are the purpose.

### ESL rule (the reader is Ukrainian)

The reader's first language is Ukrainian; English is her second. This makes
the plain-English rule stricter:

- **Simple English.** Short sentences. One idea per sentence. Common,
  everyday words.
- **No idioms, no turns of phrase.** Not "a wall of text", not "the front
  door", not "grab", not "dive into". Say what you mean directly. If a phrase
  would be confusing to a non-native speaker, rewrite it plainly.
- **Define every technical word** the first time you use it.
- When you review or edit text, actively look for idioms that slipped in and
  replace them.

## Privacy

This repo will be public and is a teaching artifact. Never add:

- any client name or client data,
- anything from other private repositories or the operator's business,
- anything that cannot be explained to a stranger.

If a change would leak any of the above, don't make it — ask first.

## What this repo is

This is a Vercel-deployed MCP server. It uses Streamable HTTP, is stateless,
and has no auth. It has two tools, `inspect_page(url)` and
`check_readability(url)`, built on the official `mcp-handler` package. It is a
single Vercel Function in `api/mcp.ts` — no web framework at all.

Settled design decisions (do not re-litigate):

- Platform Vercel, one plain Vercel Function (`api/mcp.ts`), package
  `mcp-handler@^2`. No Next.js, no React — Vercel compiles the one function
  on deploy.

- Stateless Streamable HTTP, no auth, no sessions, no SSE.

- Plain `fetch`, HTML only, no scraper, no headless browser. Simple
  guardrails only (http(s)-scheme check + a timeout) — NOT the full SSRF
  module of the original codebase. `lib/fetch.ts` already explains this.

- Failed fetches return a friendly structured result
  (`{ status: "fetch_failed", reason, detail? }`), never a thrown error.

- Tool names, descriptions, and field names in SEO vocabulary, not developer
  vocabulary ("meta description", not "og:meta extraction pipeline").

- Logic is pure and dependency-light; it reads pages through the injected DOM
  seam (`lib/dom.ts` + `lib/nodeDom.ts`), never the network directly.

## Map

- `api/mcp.ts` — the MCP server (tools + wiring), and the only Vercel-specific
  file. Read this first.
- `lib/fetch.ts` — fetch with friendly failures.
- `lib/analyze.ts` — runs both tools against fetched HTML.
- `lib/headSnapshot.ts`, `lib/head.ts` — the `inspect_page` answer.
- `lib/prose.ts` — body-prose collection.
- `lib/finders.ts`, `lib/segmentation.ts` — the readability checks.
- `lib/dom.ts`, `lib/nodeDom.ts` — the jsdom DOM seam.
- `lib/*.test.ts` — vitest tests, co-located with the module they test and
  never touching the network.
- `docs/` — the small set of repo standards.
- `vercel.json` — the platform's settings (function time budget). The server
  code itself has no Vercel-specific parts in it.

## Commands

```bash
npm run typecheck   # TypeScript type check
npm test            # vitest unit tests (co-located in lib/ as *.test.ts)
npm run dev         # run the function locally via the Vercel CLI (needs login)
```

GitHub Actions (`.github/workflows/ci.yml`) runs typecheck + test on every
push. A change must pass both. There is no build step: Vercel compiles the
single function itself on deploy.

## Conventions

- TypeScript, strict mode. Relative imports throughout.

- Tests are co-located with their module (`finders.test.ts` beside
  `finders.ts`) and use canned HTML — never the real network.

- Keep the total repo readable in one afternoon. If a change makes the repo
  noticeably bigger, it probably needs to be simpler.

- Any agent touching this repo should read `CONTEXT.md` (the shared
  vocabulary) and `README.md` (the tour) first.
