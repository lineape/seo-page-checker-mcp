---
wiki-standard: v1
name: typescript-and-node
description: "The toolchain: TypeScript strict mode, Node.js, npm, package.json, and what typecheck and test actually do."
type: topic
sources:
  - url: https://www.typescriptlang.org/
    retrieved: 2026-08-01
  - url: https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
    retrieved: 2026-08-02
  - url: https://nodejs.org/en/about
    retrieved: 2026-08-01
  - url: https://docs.npmjs.com/cli/v10/commands/npm-install
    retrieved: 2026-08-01
  - url: file:package.json
    retrieved: 2026-08-01
  - url: file:tsconfig.json
    retrieved: 2026-08-01
---

# TypeScript and Node.js

> How the code is put together: TypeScript keeps mistakes out before anything runs. Node.js is the engine that runs the server, and npm plus package.json manage the parts.

## TypeScript: a safety net for a non-coder

The code in this repo is written in **TypeScript**. TypeScript's own description is the clearest: "TypeScript extends JavaScript by adding types to the language. TypeScript speeds up your development experience by catching errors and providing fixes before you even run your code."

A "type" is a label that describes what kind of thing a value is. A page title is a *string* of text. A word count is a *number*. When code says "add a number to a number" but someone passes a string by mistake, a type catches the mismatch immediately. The mistake does not wait and fail later on a live page.

The TypeScript site says the same thing in another way: "TypeScript is a strongly typed programming language that builds on JavaScript, giving you better tooling at any scale." For this repo, the audience matters more than the scale. The type checker automatically stops whole groups of simple mistakes before they ever run. That is why the [[git-import-and-ci]] CI runs it on every push.

There is a second fact that makes TypeScript safe to adopt: it does not change how the code runs. "TypeScript code converts to JavaScript, which runs anywhere JavaScript runs." The types are removed before execution; they exist purely to catch mistakes. So TypeScript is a *checking* language layered on top of a *running* language.

## Strict mode: the checker set to maximum

TypeScript can be told to be lenient, or to check everything it possibly can. This repo chooses maximum strictness. The file `tsconfig.json` (the TypeScript configuration) contains the line:

```json
"strict": true
```

Why insist on the strictest setting for a teaching project? A lenient checker lets borderline mistakes through. A strict one refuses them. That is the property a beginner needs most.

When a future change would violate the strict rules, `npm run typecheck` fails with a message. That message, plus the code nearby, is usually enough to see what is wrong. Strict mode is the project choosing to be told about every problem it can be told about.

## What `tsc --noEmit` does

The `typecheck` script in `package.json` runs `tsc --noEmit`. `tsc` is the TypeScript checker. The `--noEmit` flag means "check the types, but do not write any files" — the check happens without producing output. The repo's CI comment calls this "the type checker (a safety net for mistakes)." It is pure verification.

It reads all the `.ts` files and applies the strict rules from `tsconfig.json`. Then it either stays silent (everything is correct) or prints errors. Nothing about running the server depends on it. It exists only to catch problems, which is why it is cheap to run on every push.

## Which TypeScript version this repo pins

The `package.json` file pins TypeScript to version 6.0.3. The newest TypeScript is 7.0.2. This repo stays on 6.0.3 on purpose.

TypeScript 7.0.2 is a complete rewrite of the compiler in the Go programming language. It does not yet offer the parts of the compiler that Vercel needs. Vercel compiles the function in `api/` itself on deploy. It reads TypeScript through a library inside the compiler.

That library is called the compiler API. TypeScript 7.0.2 removed the compiler API. So a function that must deploy cannot use 7.0.2 yet.

The newest TypeScript that still has the compiler API is 6.0.3. This repo pins that version. When Vercel supports TypeScript 7, this repo can upgrade again.

## Node.js: the engine that runs the server

**Node.js** is the program that actually executes JavaScript (and therefore TypeScript-compiled code) on a computer, outside a browser. Node's own page describes it as "a free, open-source, cross-platform JavaScript runtime environment that lets developers create servers, web apps, command line tools and scripts." This server is a server, so Node.js is its engine. When Vercel runs the function in `api/`, and when `npm test` runs the tests locally, Node.js runs both.

Node.js is also a good fit for a server like this one. It is built around handling many waiting tasks efficiently. "HTTP is a first-class citizen in Node.js, designed with streaming and low latency in mind." This server spends most of its time waiting for web pages to come back over the internet. Node.js is built for exactly that pattern.

This repo targets Node.js 20 or newer. The README says "You need Node.js 20 or newer" to run it locally. The CI workflow sets up Node.js version 22. So the answer to "which engine version" is modern Node.

## npm and package.json: the parts list

**npm** is Node.js's package manager: the tool that fetches, installs, and runs everything the repo depends on. Its docs describe `npm install` as the command that "installs a package and any packages that it depends on." Run without arguments, "by default, `npm install` will install all modules listed as dependencies in `package.json`" into a local `node_modules` folder. That is the first command anyone runs after cloning this repo. It simply means: *download all the parts the code needs to work*.

**`package.json`** is the parts list and the instruction sheet. In this repo it declares:

- **The three scripts** — short commands stored under names so nobody has to remember the full text:
  - `"dev": "vercel dev"` — run the server locally, via the Vercel command-line tool
  - `"typecheck": "tsc --noEmit"` — the type check described above
  - `"test": "vitest run"` — run the unit tests once
- **`dependencies`** — the libraries the deployed server needs at runtime: `jsdom` (turns HTML into a readable structure), `mcp-handler` (the MCP plumbing), and `zod` (describes the tools' inputs).
- **`devDependencies`** — the libraries only needed while developing and testing, such as `typescript` itself and `vitest` (the test runner).

A useful plain-English distinction: the *scripts* are how you ask npm to do things. The *dependency lists* are what npm downloads. The CI workflow uses both: `npm ci` installs the dependencies, then the scripts run the checks.

## The three scripts, and why they are all you need

For a non-technical reader, three commands cover this whole repo:

- `npm run dev` — "start the server on my computer so I can try it" (it asks you to log in to Vercel).
- `npm run typecheck` — "check the types for mistakes" (the safety net).
- `npm test` — "run every test and tell me if anything is broken" — the README calls it "the quickest way to know everything works."

There is no fourth script that builds or packages the server. As [[vercel-functions]] explains, Vercel compiles the single function itself on deploy, so a build script would do nothing useful.

## Sources

- https://www.typescriptlang.org/ (retrieved 2026-08-01) — what TypeScript is and how types catch errors
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ (retrieved 2026-08-02) — TypeScript 7.0 is the native rewrite and does not ship the compiler API
- https://nodejs.org/en/about (retrieved 2026-08-01) — what Node.js is and why it suits a server
- https://docs.npmjs.com/cli/v10/commands/npm-install (retrieved 2026-08-01) — what `npm install` does
- `file:package.json` (repo, retrieved 2026-08-01) — the scripts and dependency lists quoted above
- `file:tsconfig.json` (repo, retrieved 2026-08-01) — the `"strict": true` setting

## Related

- [[git-import-and-ci]] — where `typecheck` and `test` are run automatically on every push
- [[tests]] — what `npm test` actually runs, and how the tests work
- [[vercel-functions]] — the one function this toolchain produces and Vercel runs

## Summary

TypeScript is a layer of checking on top of JavaScript. It labels what kind of data everything is and catches mistakes before the code ever runs. This repo runs it in strict mode with `tsc --noEmit` on every push. Node.js runs the server and the tests. npm plus `package.json` manage the parts and the three commands (`dev`, `typecheck`, `test`). For a non-technical owner, the toolchain is reassurance: a machine checks the code, and nothing needs manual building.
