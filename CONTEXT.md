# Context — the vocabulary this repo shares

This file fixes the meaning of every term used in the code, the README, and
the conversation around this server. Writing it down matters. A non-technical
person and a machine must look at the same words and mean the same thing.
That is the whole point of the project. When a term here disagrees with how it
is used somewhere else, this file wins.

## The setting

- **SEO (Search Engine Optimization)** — making a web page easy for search
  engines to understand, so it ranks well. Everything in this repo exists to
  answer SEO questions about a page.

- **MCP (Model Context Protocol)** — the standard way an AI assistant asks a
  program to do something. The assistant is the **client**; the program that
  does the work is the **server**.

- **MCP server** — what this repo is. It publishes tools and answers requests
  to run them. It is **stateless**: every request is answered fresh, no login,
  no conversation remembered.

- **Streamable HTTP** — the way the client and server talk: ordinary web
  requests (`POST`/`GET`) over HTTPS. No other machinery needed.

- **Vercel** — the free hosting service this server deploys to. Vercel turns
  the repo into a live public URL on every push.

- **Vercel Function** — the way this server runs on Vercel: any file in the
  `api/` folder becomes a live endpoint at `/api/<file-name>`. No web
  framework involved — only a function that takes a web request and returns a
  web response. This whole server is one such function (`api/mcp.ts`).

## The things a page is made of

- **URL** — a web address. Only `http://` and `https://` URLs are accepted;
  anything else is refused before any network request is made.

- **HTML** — the language web pages are written in. `<h1>`, `<p>`, `<img>` are
  HTML **tags**.

- **DOM (Document Object Model)** — the structure of a page, as a tree of
  tags: the `<head>` (page metadata) and the `<body>` (the visible page).
  Code cannot "see" a page like a person; it reads this tree instead.

- **jsdom** — the library that turns a string of HTML into a DOM on the server
  side, without opening a browser.

- **DOM adapter (the "DOM seam")** — the one place that decides which library
  makes the DOM. The checks never mention jsdom; they only know the seam
  (`lib/dom.ts`). This is what keeps the checks pure and testable.

- **Parse once** — "parse" means turning a string of HTML into a DOM tree,
  so code can read the page's structure. This server parses a page exactly
  once per request. Every answer reads the same parsed document, so the page
  is never parsed twice.

- **Head** — the top section of a page, invisible to readers but read by
  search engines: the `<title>` and the `<meta>` tags.

- **Title** — the page's `<title>`: the headline shown in search results.

- **Meta description** — the `<meta name="description">` text shown under the
  title in search results.

- **Canonical** — the `<link rel="canonical">`: the page's declared "main"
  URL, used when the same content lives at several addresses.

- **Open Graph (og) tags** — `<meta property="og:...">` tags: how a page
  describes itself when shared on social media (og:title, og:image, ...).

- **Robots meta** — the `<meta name="robots">` value telling search engines
  whether to index the page and follow its links.

- **Heading** — an `<h1>` to `<h6>` tag. The outline of a page: its section
  titles and their importance.

- **Image alt** — the `alt` attribute on an `<img>`: the text describing the
  image. It shows when the image cannot be displayed. Search engines read it
  too. An image without `alt` is **missing alt**.

## The parts the readability check reads

- **Prose** — the actual writing of a page: `<p>` paragraphs, `<li>` list
  items, `<blockquote>` quotes. Headings, captions, table cells, code, menus
  and footers are NOT prose. A readability score that graded menus would be
  nonsense, so they are excluded.

- **Prose block** — one visual paragraph of prose, the unit the readability
  check works on.

- **Sentence** — one sentence of text. Splitting text into sentences is done
  by hand (`lib/segmentation.ts`) so the answer never changes between systems.

- **Sentence length** — how many words are in a sentence. The finder flags any
  sentence over the limit (20 words by default).

- **Sentences per paragraph** — how many sentences are in one paragraph. The
  finder flags any paragraph over the limit (5 by default) — but only real
  `<p>` paragraphs, never list or quote prose.

- **maxWords** — the caller's own sentence-length limit. `check_readability`
  accepts it as an optional input. The default is 20 words.

- **maxSentences** — the caller's own sentences-per-paragraph limit.
  `check_readability` accepts it as an optional input. The default is 5
  sentences.

- **Readability finder** — a check that *finds* problems and points at them;
  it does not hand out a pass/fail grade. Each one returns **findings**.

- **Finding** — one located problem: which paragraph, which sentence, the
  offending text, the measured value, and the limit it exceeded.

- **paragraphsScanned** — how many prose blocks the check actually read. A
  page with no prose answers zero. An empty findings list can mean "checked
  and clean" or "nothing to check". The count keeps those two cases apart.

## The internet parts

- **Fetch** — the act of asking the internet for a page, and the built-in
  browser function that does it. A **redirect** is when one URL quietly points
  at another. Redirects are followed automatically. The final URL is what
  gets reported.

- **Fetch failure** — any of the normal reasons a page does not come back:
  the URL was malformed, the scheme was not http(s), or the request timed
  out. The site answered with an error status, or the answer was not a web
  page. Or the site was unreachable. Failures are answered with a **friendly,
  structured result** (`{ status: "fetch_failed", reason, detail? }`), never
  an error that ends the conversation.

- **page_too_large** — a fetch failure reason. The page was bigger than
  5 MB (megabytes). The server stops the download and reports this reason
  instead of loading the whole page into memory.

- **Timeout** — giving up after waiting too long (10 seconds here) so a slow
  page never hangs the server.

- **SSRF** — a class of attack where a server is tricked into fetching
  addresses on a private network. This server relies on Vercel to protect it
  from that attack; we have not verified that protection ourselves. The code
  keeps only a scheme check and a timeout. A server on your own
  infrastructure would need stricter checks.

## The project parts

- **Tool** — one thing a client can ask the server to do. This repo has two:
  `inspect_page(url)` and `check_readability(url)`.

- **inspect_page** — the tool returning the page's SEO snapshot (Title, meta
  description, canonical, og tags, robots meta, heading outline, image-alt
  coverage).

- **check_readability** — the tool returning the readability findings. It
  accepts an optional `maxWords` and `maxSentences`. That lets a client check
  a page against its own style guide.

- **CI (Continuous Integration)** — GitHub's automatic checks: the type
  check and the unit tests, run on every push. There is no separate "build"
  step — Vercel compiles the function in `api/` itself when it deploys.

- **Test** — a small program that feeds code a pretend input and checks the
  output, so we can prove the code works without touching the internet.
