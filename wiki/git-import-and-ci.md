---
wiki-standard: v1
name: git-import-and-ci
description: Deploying by connecting GitHub to Vercel, and the CI checks (typecheck + tests) that run on every push.
type: topic
sources:
  - url: https://vercel.com/docs/deployments/git
    retrieved: 2026-08-01
  - url: https://docs.github.com/en/actions
    retrieved: 2026-08-01
  - url: file:.github/workflows/ci.yml
    retrieved: 2026-08-01
  - url: file:README.md
    retrieved: 2026-08-01
---

# Git import and CI

> Two systems support this server. Vercel watches your GitHub repo and redeploys on every push. GitHub's CI checks run first, so a broken change never goes live.

## The deploy flow in plain words

This server deploys with "zero configuration" — that is the README's phrase and it is accurate. The whole idea is that you connect Vercel and GitHub once. After that, you only push code.

The flow, step by step:

1. **You push to GitHub.** A push is the act of sending your latest code from your computer to the repository on GitHub.

2. **Vercel notices.** Once the repo is connected (the "git import"), every push triggers Vercel. Vercel's docs: "Vercel allows for automatic deployments on every branch push and merges onto the production branch of your GitHub, GitLab, Bitbucket and Azure DevOps Pipelines projects."

3. **Vercel builds and deploys.** Vercel takes the fresh code, compiles the one function in `api/`, and puts a new version of your server live.

4. **You get a live URL.** Something like `https://seo-page-checker.vercel.app`, which never changes even as the code behind it updates.

The connection is set up once, in the browser. Vercel's docs describe the steps: "Setting up your GitHub, GitLab, or Bitbucket repository on Vercel is only a matter of clicking the 'New Project' button on the top right of your dashboard and following the steps." The README explains the same process in its "Deploy it (free, on Vercel)" section. Push the repo to your GitHub account. Then import it with "Add New → Project → Import". Since "Vercel recognises the `api/` folder on its own," you leave every setting at its default and click **Deploy**.

The most important consequence is what you never have to do: there is no step called "deploy" after the first one. Every future change is a push, and Vercel handles the rest. Vercel even previews work before it goes live — "Preview deployments for every push" — so a branch under development gets its own trial URL.

## The safety net: CI runs before the deploy

If pushing to GitHub causes a deploy, something must stop a bad change before it breaks the live server. That something is **CI** (Continuous Integration). GitHub runs these checks in a fresh copy of the repo on every push.

GitHub's own description of the feature: "Automate, customize, and execute your software development workflows right in your repository with GitHub Actions." This repo's workflow is in `.github/workflows/ci.yml`. Its opening comment explains it in plain English: "a set of checks that GitHub runs automatically every time code is pushed." Concretely, on a push, GitHub makes a fresh copy of the repo. Then it installs the dependencies and runs two commands:

1. `npm run typecheck` — "the type checker (a safety net for mistakes)"
2. `npm test` — "the unit tests"

"If either fails, the push is flagged on GitHub," the comment continues. The README states the result: "Every time you push to GitHub, Vercel redeploys automatically, and the checks in `.github/workflows/ci.yml` run first — so a broken change never reaches the live server."

That ordering matters. The checks run first. If they fail, the push is flagged *before* the broken code becomes the live server.

The type check catches careless mistakes. The tests prove the tools still answer correctly. Only a push that passes both is worth deploying. This is why a non-technical person can trust the live server without reading the code. A machine checked it before it went live.

## Why there is deliberately no build step

Most repos' CI pipelines have three phases: build, test, deploy. This repo's has exactly two — typecheck and test — and the omission is deliberate. The explanation is in the workflow file itself:

"There is no 'build' step here on purpose: Vercel compiles the single function in api/ itself when it deploys, so there is nothing for CI to build."

That is a direct consequence of the [[vercel-functions]] design. The whole server is one plain file in the `api/` folder. There is no application to compile into a bundle. Vercel compiles that one function during its own deploy step.

A separate build in CI would only repeat that work. These two checks are the entire cost of that protection. It is exactly the small, readable design this repo is about.

## The workflow, read line by line

The workflow file (`.github/workflows/ci.yml`) does its work in four named steps, each with a plain-English label:

- **"Get the code"** — `actions/checkout@v4` copies the repo into GitHub's fresh workspace.
- **"Set up Node.js"** — `actions/setup-node@v4` installs Node.js version 22 (the runtime the server needs), with npm's package cache enabled so repeat runs are fast.
- **"Install dependencies"** — `npm ci` downloads every library the repo lists in `package.json`.
- **"Type check" then "Run the tests"** — `npm run typecheck` followed by `npm test`. If either exits with a failure, GitHub marks the run red.

## What this repo's README documents

The deploy walkthrough is in the README under "Deploy it (free, on Vercel)" — four numbered steps from "Push this repository to your GitHub account" through pointing Claude Code at the live URL. The same README also explains the CI design in "How we know it works": "GitHub runs both on every push. There is no 'build' step — Vercel compiles the one function itself when it deploys, so the tests and type check are all CI needs."

## Sources

- https://vercel.com/docs/deployments/git (retrieved 2026-08-01) — auto-deploys on push, git-import setup, previews
- https://docs.github.com/en/actions (retrieved 2026-08-01) — what GitHub Actions is
- `file:.github/workflows/ci.yml` (repo, retrieved 2026-08-01) — the checks, the node-version, and the "no build step" comment
- `file:README.md` (repo, retrieved 2026-08-01) — the deploy walkthrough and "checks run first" guarantee

## Related

- [[vercel-functions]] — the single function that CI protects and Vercel compiles
- [[typescript-and-node]] — what "typecheck" and the dependencies actually are
- [[tests]] — the tests CI runs, and what they prove

## Summary

Deploying means connecting the GitHub repo to Vercel once. After that, every push becomes a new live deployment at a stable URL. Before any of that goes live, GitHub's CI workflow (`.github/workflows/ci.yml`) checks the code. It runs the type checker and the tests in a fresh copy of the repo.

A broken change is flagged before it ever reaches the server. There is deliberately no build step because Vercel compiles the single `api/` function itself on deploy. For a non-technical owner, the whole system means: change a file, push. A machine has already double-checked the result before the world sees it.
