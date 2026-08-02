# Repository standards

The few rules this repo lives by. They exist to keep the project readable by
its audience and by the agents that maintain it. Its audience is a
non-technical reader. Where anything else disagrees with these, these win.

## 1. Write for the reader

- Every file opens with a plain-English header: what the file is and why it
  exists.

- Explain *why* at least as much as *what*. "We hand-roll sentence splitting
  so the answers never change between systems" is more valuable than "split
  on punctuation."

- Tool names, field names, and descriptions use the domain's own vocabulary
  (see `CONTEXT.md`): "meta description", not "head-meta extraction."

- Comments explain tricky lines; they do not narrate obvious ones.

- **The reader's first language is Ukrainian. Use simple English:** short
  sentences, one idea per sentence, common everyday words. No idioms and no
  turns of phrase ("a wall of text", "the front door", "grab", "dive into")
  — say what you mean directly. Define every technical word the first time
  you use it.

## 2. Keep it small

- One job per file. If a file is doing two things, split it.
- Prefer a few clear functions to a clever one-liner.
- The whole repo should stay readable in one afternoon. Growth needs a
  reason.

## 3. Make it pure

- Logic reads pages through the DOM seam (`lib/dom.ts`), never the network
  directly. Only `lib/fetch.ts` talks to the internet.
- Missing values are empty strings or zero counts — "no title" is information,
  not a crash.
- Failures are friendly and structured, not thrown errors.

## 4. Test it

- Tests sit next to the code they test (`finders.test.ts` beside
  `finders.ts`) and use canned HTML — never the real network.
- A change that adds behavior adds a test.
- The gates are `npm run typecheck` and `npm test`. GitHub runs both on every
  push; they must pass before merging. There is no build step — Vercel
  compiles the function in `api/` itself when it deploys.

## 5. Stay public-safe

- No client names, no client data, nothing from private projects, nothing
  that would embarrass a stranger reading the repo. When in doubt, leave it
  out.

## 6. TypeScript, strictly

- TypeScript with `strict: true`. Types are the documentation the compiler
  enforces; a new module is typed from the start.
- Relative imports throughout; no path aliases.
