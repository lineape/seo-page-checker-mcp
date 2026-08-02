---
wiki-standard: v1
name: the-dom-seam
description: "Why the checks use an injected parser (lib/dom.ts) instead of calling jsdom directly: one seam, easy to test and swap."
type: topic
sources:
  - url: file:CONTEXT.md
    retrieved: 2026-08-01
  - url: file:lib/dom.ts
    retrieved: 2026-08-01
  - url: file:lib/nodeDom.ts
    retrieved: 2026-08-01
  - url: file:lib/analyze.ts
    retrieved: 2026-08-01
---

# The DOM seam: one small contract between the checks and jsdom

> Why the checks use an injected parser (lib/dom.ts) instead of calling jsdom directly: one seam, easy to test and swap.

## What a seam is

A **seam** is a fixed meeting point between two parts of a program. Each side agrees on the same small rules, and neither side needs to know how the other side works inside. Think of a wall socket: any device with the same plug fits into it. The socket is the seam; the device behind the wall can be changed without touching the plug.

The idea has one job here: it separates "the checks that ask questions" from "the library that builds the tree." `CONTEXT.md` names it in the shared vocabulary:

> "DOM adapter (the 'DOM seam') — the one place that decides which library makes the DOM. The checks never mention jsdom; they only know the seam (`lib/dom.ts`). This is what keeps the checks pure and testable."

## What lib/dom.ts declares

`lib/dom.ts` is the contract. It does not use any library. Its header states the promise in one line:

> "Give me something that can turn a string of HTML into a DOM document, and the checks will never need to know which library you used."

The file declares a type called `AuditDom` with exactly one operation, named `parse`. The operation's comment describes it as "Turn a string of HTML into a parsed web-page structure." In code:

```ts
export interface AuditDom {
  parse(markup: string, type: "text/html"): Document;
}
```

An `AuditDom` is anything that can take an HTML string and give back a DOM document. That is the whole contract — one operation, one job.

## What lib/nodeDom.ts provides

`lib/nodeDom.ts` is the real implementation. Its header introduces it:

> "The real 'browser' for our server: a library called jsdom that can read HTML and build a DOM document in memory, with no window on screen."

It defines a function `createNodeDom()` that returns an `AuditDom`. The function is described in one comment line. It says: "One jsdom window's parser, wrapped to look like our AuditDom." Then it builds a jsdom window once, and answers every `parse` call through that window's `DOMParser`:

```ts
export function createNodeDom(): AuditDom {
  const { window } = new JSDOM("");
  return {
    parse: (markup, type) =>
      new window.DOMParser().parseFromString(markup, type),
  };
}
```

So: `lib/dom.ts` declares the contract, `lib/nodeDom.ts` provides it, and jsdom is the library that does the work.

## The payoff: the checks never mention jsdom

`lib/dom.ts` explains why the two are kept apart:

> "Keeping the two apart means the checks never mention jsdom by name — easy to swap, easy to test, and each file has exactly one job."

Three results follow.

**Easy to test.** The checks only know the seam, so tests can give the checks a fake `AuditDom` instead of real jsdom. The file `lib/analyze.ts`, which runs both tools, explains the point in its header. It says "the tests call it with canned HTML so they never touch the network." The tests use the same seam the real code uses.

**Easy to swap.** If a better parser ever replaces jsdom, only `lib/nodeDom.ts` changes. Every other file keeps working because it only knows `AuditDom`.

**Each file has one job.** The file `lib/analyze.ts` imports only the contract — `import type { AuditDom } from "./dom";` — and receives a working parser as an argument. Look at its function signature:

```ts
export function analyzePage(
  html: string,
  finalUrl: string,
  dom: AuditDom,
): AnalyzePageResult {
```

`analyzePage` receives a `dom` and never asks where it came from. It parses the HTML once. Then it feeds that one document to `buildHeadSnapshot` and to `proseBlocksOf`. The repo's AGENTS.md guide describes the whole design in one line: "it reads pages through the injected DOM seam (`lib/dom.ts` + `lib/nodeDom.ts`), never the network directly."

## Why the seam matters for this repo

This repo is read by a non-technical person, and it is kept deliberately small. The seam is what keeps the reading logic pure. The checks work on a tree of tags — the idea from [[html-and-dom]]. The tree is built by whatever library is behind the seam, which is jsdom ([[jsdom]]).

Because of the seam, the question "how does a page become a DOM?" has exactly one answer in the code. The question "how does the DOM become an answer?" is answered entirely on the other side of the seam. Each half can be understood on its own.

## Sources

- This repo's `lib/dom.ts` (retrieved 2026-08-01) — the `AuditDom` contract
- This repo's `lib/nodeDom.ts` (retrieved 2026-08-01) — the jsdom implementation behind the seam
- This repo's `lib/analyze.ts` (retrieved 2026-08-01) — where both tools are run through the seam

## Related

- [[jsdom]] — the library that lives behind the seam
- [[html-and-dom]] — the tree the seam builds and the checks read
- [[tests]] — how the same seam lets the tests run without the network

## Summary

The DOM seam is a tiny contract — one operation called `parse`. It separates the checks from the library that builds the DOM. The file `lib/dom.ts` declares the contract, and `lib/nodeDom.ts` provides the jsdom implementation behind it. Because the checks only ever see the seam, they never mention jsdom; the tests can swap in pretend parsers. The library can be replaced by changing one file, and each side stays simple enough to understand on its own.
