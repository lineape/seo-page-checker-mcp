/**
 * WHAT THIS FILE IS
 * -----------------
 * The wiki checking its own honesty. A wiki page often quotes a repo file word
 * for word. The page declares that file in its front matter as a "file:"
 * source. This test makes sure every such quote still exists in the file it
 * came from. If the code changes and the wiki quote drifts, this test fails
 * and says exactly which page, which source file, and which quote.
 *
 * Three rules keep the check fair:
 *
 *   1. Short quotes are skipped. A few words in quote marks is usually an
 *      inline phrase, not a real citation, so it is not checked.
 *   2. A quote must appear in at least one of the page's declared "file:"
 *      sources. Quotes from outside the repo (the JSON spec at json.org, MDN,
 *      the MCP specification) cannot be checked offline, so they are listed in
 *      ALLOWED_EXTERNAL_QUOTES below, with a note about each one.
 *   3. Before comparing, the quote and the source text are normalized the same
 *      way. Markdown symbols (backticks, bold markers, hash marks) are removed,
 *      every quote mark is ignored, the case is ignored, and every run of
 *      whitespace becomes one space. So "<p>" in backticks in the wiki matches
 *      a plain <p> in the source, and "'Prose'" in single quotes matches
 *      "Prose" in double quotes. The wiki also deliberately writes a partial
 *      quote with a lower-case first letter; ignoring the case lets that match
 *      too.
 *
 * Two kinds of text are not real quotes and are skipped before the check:
 * a quote that spans a line break, and a fragment that starts or ends with
 * punctuation. Both are artifacts: an unmatched quote mark paired itself with
 * a far-away quote mark, so the "quote" is really page structure, not a
 * citation.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Quotes shorter than this (after normalization) are not checked. */
const MIN_QUOTE_CHARS = 15;

/**
 * Quotes that cannot be checked against a repo file. Each entry is quoted as
 * it appears in the wiki. A quote may be here because it comes from an outside
 * source (a spec or a reference site), or because it is the wiki's own words
 * in quote marks for emphasis, not a citation. The note under each entry says
 * which case it is and where the quote comes from.
 */
const ALLOWED_EXTERNAL_QUOTES: string[] = [
  // --- Quotes from MDN, the web's main reference ---
  "The <meta> HTML element represents metadata that cannot be represented by other meta-related elements, such as <base>, <link>, <script>, <style>, or <title>.",
  "The name and content attributes can be used together to provide document metadata in terms of name-value pairs, with the name attribute giving the metadata name, and the content attribute giving the value.",
  "HTML (HyperText Markup Language) is the most basic building block of the Web. It defines the meaning and structure of web content.",
  "to annotate text, images, and other content for display in a Web browser. HTML markup includes special",
  "such as <head>, <title>, <body>, ... <p>, ... <img> ...",
  "An HTML element is set off from other text in a document by",
  "The Document Object Model (DOM) connects web pages to scripts or programming languages by representing the structure of a document—such as the HTML representing a web page—in memory.",
  "The DOM represents a document with a logical tree. Each branch of the tree ends in a node, and each node contains objects.",
  "When a web browser parses an HTML document, it builds a DOM tree and then uses it to display the document.",
  "Other technologies besides HTML are generally used to describe a web page's appearance/presentation (CSS) or functionality/behavior (JavaScript).",
  "For example, Node.js runs JavaScript programs on a computer, but provides a different set of APIs, and the DOM API is not a core part of the Node.js runtime.",
  "Property names must be double-quoted strings; trailing commas are forbidden.",
  // MDN page title, listed in a page's Sources section.
  "HTML: HyperText Markup Language",

  // --- Quotes from json.org, the official JSON home page ---
  "JSON (JavaScript Object Notation) is a lightweight data-interchange format. It is easy for humans to read and write. It is easy for machines to parse and generate.",
  "a collection of name/value pairs",
  "an ordered list of values",
  "An _object_ is an unordered set of name/value pairs. An object begins with { left brace and ends with } right brace. Each name is followed by : colon and the name/value pairs are separated by , comma.",
  "An _array_ is an ordered collection of values. An array begins with [ left bracket and ends with ] right bracket. Values are separated by , comma.",
  "A value can be a _string_ in double quotes, or a _number_, or true or false or null, or an _object_ or an _array_. These structures can be nested.",

  // --- Quotes from the Open Graph protocol site (ogp.me) ---
  "The Open Graph protocol enables any web page to become a rich object in a social graph.",

  // --- Quotes from the Model Context Protocol (MCP) spec and site ---
  "MCP (Model Context Protocol) is an open-source standard for connecting AI applications to external systems.",
  "Think of MCP like a USB-C port for AI applications. Just as USB-C provides a standardized way to connect electronic devices, MCP provides a standardized way to connect AI applications to external systems.",
  "Each tool is uniquely identified by a name and includes metadata describing its schema.",
  "Tools in MCP are designed to be **model-controlled**, meaning that the language model can discover and invoke tools automatically based on its contextual understanding and the user's prompts.",
  "To discover available tools, clients send a tools/list request.",
  "Servers **SHOULD** implement proper authentication for all connections",
  "The client sends every JSON-RPC request or notification as its own HTTP POST.",
  "The server **MUST** provide a single HTTP endpoint path (hereafter referred to as the **MCP endpoint**) that supports both POST and GET methods.",
  "This transport uses HTTP POST and GET requests.",
  "The server answers each request with either a single JSON object or a Server-Sent Events (SSE) stream scoped to that request, carrying request-related notifications followed by the final response.",
  "Server can optionally make use of [Server-Sent Events](https://en.wikipedia.org/wiki/Server-sent_events) (SSE) to stream multiple server messages.",
  "Removal of the GET stream endpoint.",
  "A server using the Streamable HTTP transport **MAY** assign a session ID at initialization time, by including it in an Mcp-Session-Id header on the HTTP response containing the InitializeResult.",
  "Removal of protocol-level sessions.",

  // --- Quotes from Vercel's documentation ---
  "You can create a function in other frameworks or with no frameworks by defining your function in a file under /api in your project. Vercel will deploy any file in the /api directory as a function.",
  "also support the fetch Web Standard export ... It uses the Web Handlers syntax and allows you to handle all HTTP methods inside a single function.",
  "the maximum duration in seconds that your function can run for",
  "Vercel allows for automatic deployments on every branch push and merges onto the production branch of your GitHub, GitLab, Bitbucket and Azure DevOps Pipelines projects.",
  "Setting up your GitHub, GitLab, or Bitbucket repository on Vercel is only a matter of clicking the 'New Project' button on the top right of your dashboard and following the steps.",
  "Preview deployments for every push",
  "Vercel creates a new function invocation for each incoming request. If another request arrives soon after the previous one, Vercel reuses the same function instance to optimize performance and cost efficiency.",
  "Vercel scales your functions down to zero when there are no incoming requests.",
  "Vercel Functions handle each incoming request as a new invocation, scaling automatically so you don't need to manage servers.",
  "scales your functions down to zero when there are no incoming requests.",
  "If a function runs for longer than its set maximum duration, Vercel will terminate it.",
  "Allow sufficient time for your function to complete its normal operations",
  "Set a reasonable limit to prevent abnormally long executions.",
  "300s default and maximum.",
  "Maximum memory — Hobby: 2 GB.",
  "The maximum payload size for the request body or the response body of a Vercel Function is 4.5 MB.",
  "By allowing concurrent execution within the same instance (and so using idle time for compute), fluid compute reduces cold starts, lowers latency, and saves on compute costs.",

  // --- Quotes from Google's Search Central documentation ---
  "Google's automated ranking systems are designed to prioritize helpful, reliable information that's created to benefit people, and not content that's created to manipulate search engine rankings.",
  "After reading your content, will someone leave feeling they've learned enough about a topic to help achieve their goal?",
  "Will someone reading your content leave feeling like they've had a satisfying experience?",
  "satisfying experience.",
  "Google's core ranking systems look to reward content that provides a good page experience.",
  "SEO can be a helpful activity when it is applied to people-first content, rather than search engine-first content.",
  "are designed to prioritize helpful, reliable information that's created to benefit people.",
  "the title of a search result on Google Search and other properties (for example, Google News) that links to the web page.",
  "it's often the primary piece of information people use to decide which result to click.",
  "Content in og:title meta tags",
  "The snippet is sourced from the actual content of the page the search result is linking to... Occasionally the snippet may be sourced from the contents of the meta description tag, which is typically a succinct, one- or two-sentence summary of the page.",
  "Search engines choose a single URL (the canonical URL) to show users, per piece of content.",
  "Google supports various ways that lets you opt out of crawling and indexing of your URLs.",
  "Break up long content into paragraphs and sections, and provide headings to help users navigate your pages.",
  "Alt text is a short, but descriptive piece of text that explains the relationship between the image and your content. It helps search engines understand what your image is about.",
  "There are no secrets here that'll automatically rank your site first in Google (sorry!).",
  "While there's no guarantee that any particular site will be added to Google's index, sites that follow the Search Essentials are more likely to show up in Google's search results.",
  // Google page titles, listed in pages' Sources sections.
  "Creating Helpful, Reliable, People-First Content",
  "SEO Starter Guide: The Basics",
  "Influencing Title Links in Google Search",

  // --- Quotes from Claude Code's documentation ---
  "HTTP servers are the recommended option for connecting to remote MCP servers. This is the most widely supported transport for cloud-based services.",
  "register a new MCP server with Claude Code.",
  "claude mcp add confirms a successful add by printing an Added ... line, which means the configuration was written.",
  "capability discovery requests that run after a successful connection, such as tools/list, prompts/list, and resources/list.",

  // --- Quotes from GitHub's documentation ---
  "Automate, customize, and execute your software development workflows right in your repository with GitHub Actions.",

  // --- Quotes from the jsdom library's README ---
  "jsdom is a pure-JavaScript implementation of many web standards, notably the WHATWG DOM and HTML Standards, for use with Node.js.",
  "In general, the goal of the project is to emulate enough of a subset of a web browser to be useful for testing and scraping real-world web applications.",
  "jsdom does not have the capability to render visual content.",
  "Pass the constructor a string. You will get back a JSDOM object, which has a number of useful properties, notably window.",
  "for use with Node.js",

  // --- Quotes from the TypeScript, Node.js, and npm sites ---
  "TypeScript extends JavaScript by adding types to the language. TypeScript speeds up your development experience by catching errors and providing fixes before you even run your code.",
  "add a number to a number",
  "TypeScript is a strongly typed programming language that builds on JavaScript, giving you better tooling at any scale.",
  "TypeScript code converts to JavaScript, which runs anywhere JavaScript runs.",
  "a free, open-source, cross-platform JavaScript runtime environment that lets developers create servers, web apps, command line tools and scripts.",
  "HTTP is a first-class citizen in Node.js, designed with streaming and low latency in mind.",
  "installs a package and any packages that it depends on.",
  "by default, npm install will install all modules listed as dependencies in package.json",

  // --- Quotes from the vitest site ---
  "Next Generation Testing Framework",
  "A Vite-native testing framework. It's fast!",

  // --- Quotes from the mcp-handler package (Vercel's MCP adapter) ---
  "a framework-agnostic HTTP adapter for hosting Model Context Protocol (MCP) servers",
  "turns an MCP server definition into a Web-standard (Request) => Promise<Response> handler",
  "A Vercel adapter for the Model Context Protocol (MCP), enabling real-time communication between your applications and AI models.",
  "supports Streamable HTTP",

  // --- Quotes from this repo's own files, on pages that do not declare
  // those files as sources. Each quote is verbatim; the page simply did not
  // list the file it came from. They cannot be checked by this test, but each
  // one states which repo file it quotes. ---
  // Quotes README.md.
  "The server is one file (api/mcp.ts); it does not sit inside a web framework. Vercel sees the file in its api/ folder and turns it into a live internet endpoint. Everything else in the repo either helps that one file do its job (lib/) or proves it works (the tests).",
  "You need Node.js 20 or newer.",
  "You need Node.js 20 or newer",
  "the quickest way to know everything works.",
  "a page with a very long sentence in its navigation will mention it",
  "Title, meta description, canonical URL, Open Graph tags, robots meta, heading outline (H1–H6), and image-alt coverage.",
  // Quotes api/mcp.ts.
  "what tools do you have?",
  // Quotes CONTEXT.md, the shared vocabulary file.
  "Head — the top section of a page, invisible to readers but read by search engines: the <title> and the <meta> tags.",
  "HTML — the language web pages are written in.",
  "the <head> (page metadata) and the <body> (the visible page).",
  "a page like a person; it reads this tree instead.",
  "Splitting text into sentences is done by hand (lib/segmentation.ts) so the answer never changes between systems.",
  "a small program that feeds code a pretend input and checks the output, so we can prove the code works without touching the internet.",
  // A quote of CONTEXT.md whose nested double quotes split the quote into
  // fragments; this fragment comes from CONTEXT.md, which the page does not
  // declare as a source.
  "DOM adapter (the",
  // Quotes AGENTS.md, the agent guide.
  "Stateless Streamable HTTP, no auth, no sessions, no SSE.",
  "it reads pages through the injected DOM seam (lib/dom.ts + lib/nodeDom.ts), never the network directly.",
  // Quotes a test name in lib/headSnapshot.test.ts.
  "reports empty strings and zero counts when nothing is present",
  // Quotes the CI workflow file.
  "the type checker (a safety net for mistakes).",

  // --- Quotes of this repo's files that cannot match because of a small
  // difference in how the wiki wrote them. Each is deliberate, not drift. ---
  // The source writes this inside parentheses; the wiki quotes only the
  // phrase, so the closing parenthesis is missing.
  "a very long excerpt is not useful in a chat window.",
  // The source is a comment in api/mcp.ts with a "//" marker in the middle of
  // the sentence; the marker breaks a word-for-word match.
  "The { fetch } shape means every HTTP method (GET and POST) is handled by this single function.",
  // Partial quotes of CONTEXT.md and README.md that use "..." to skip the
  // middle of the sentence.
  "are answered with a friendly, structured result ... never an error that ends the conversation.",
  "it is not the full audit... this is deliberately just two of its building blocks, kept small enough to read.",

  // --- The wiki's own words, put in quote marks for emphasis or as examples.
  // These are not citations, so no repo file contains them. ---
  "data about data",
  "Pure JavaScript",
  "Data-interchange format",
  "the title is 'About Our Company', the canonical is 'https://example.com/about'",
  "what are the named things, and what is each one?",
  "what is in this list, in order?",
  "About Our Company",
  "SEO Page Checker 0.1.0",
  "the page's writing",
  "Helpful, reliable",
  "what does this page's SEO foundation look like?",
  "now continue from the last request",
  "here is a request to run check_readability on this URL",
  "one URL, POST in, JSON back",
  "the checks that ask questions",
  "the library that builds the tree.",
  "how does a page become a DOM?",
  "how does the DOM become an answer?",
  "check the types, but do not write any files",
  "which engine version",
  "start the server on my computer so I can try it",
  "check the types for mistakes",
  "run every test and tell me if anything is broken",
  "web request / web response",
  "running and deploying",
  "run this tool on this page",
  // A label in a Sources section, describing the README's guarantee.
  "checks run first",
];

/** Every wiki page, in a stable order. */
function wikiFiles(): string[] {
  return readdirSync("wiki")
    .filter((file) => file.endsWith(".md"))
    .map((file) => join("wiki", file))
    .sort();
}

/** Read one repo file once and reuse it, since many pages share sources. */
const sourceCache = new Map<string, string>();

function sourceText(path: string): string {
  if (!sourceCache.has(path)) {
    sourceCache.set(path, readFileSync(path, "utf8"));
  }
  return sourceCache.get(path) ?? "";
}

/** The "file:" source paths a wiki page declares in its front matter. */
function fileSources(markdown: string): string[] {
  const frontmatter = markdown.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatter) return [];
  return frontmatter[1]
    .split("\n")
    .filter((line) => line.trim().startsWith("- url: file:"))
    .map((line) => line.trim().replace(/^- url: file:/, ""));
}

/** Remove the front matter block: it is page metadata, not page content. */
function withoutFrontmatter(markdown: string): string {
  return markdown.replace(/^---\n[\s\S]*?\n---\n?/, "");
}

/** Remove fenced code blocks: code samples are not prose quotes. */
function withoutCodeBlocks(markdown: string): string {
  return markdown.replace(/```[\s\S]*?```/g, " ");
}

/**
 * Everything between double quote marks (straight " or curly "). This is the
 * same quote finder the docs audit (scripts/docs-audit.test.ts) uses.
 */
function quotedStrings(markdown: string): string[] {
  const matches = markdown.match(/["“][^"”]+["”]/g) ?? [];
  return matches
    .map((match) => match.slice(1, -1))
    // A real quote is a line of prose. A match that spans a line break is an
    // artifact: an unmatched quote mark paired itself with a far-away quote
    // mark, so the "quote" is really page structure, not a citation.
    .filter((content) => !content.includes("\n"));
}

/**
 * Make two texts comparable. Backticks and bold markers are markdown, not
 * content — the wiki writes "<p>" in backticks while the source has a raw
 * <p>. Quote marks are ignored so the wiki may wrap a source word in single
 * quotes ("'Prose'") while the source uses double quotes ("\"Prose\""), and
 * the comparison is case-insensitive because a partial quote may start
 * mid-sentence in the wiki with a lower-case first letter while the source
 * capitalizes it. Whitespace runs become one space, so a quote split across
 * lines in the wiki can match text on one line in the source.
 */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*#]/g, "")
    .replace(/["“”'‘’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A real quote is a line of prose: it starts with a letter or digit and ends
 * with a letter, a digit, a period, a question or exclamation mark, or an
 * ellipsis. A quote without this shape is an artifact of the quote finder: an
 * unmatched quote mark paired itself with a far-away quote mark, so the
 * "quote" is really a slice of page structure (like `rel="canonical">`) or a
 * fragment that starts or ends with punctuation. Artifacts are not citations,
 * so they are not checked.
 */
function hasQuoteShape(text: string): boolean {
  return /^[\p{L}\p{N}]/u.test(text) && /[\p{L}\p{N}.?!…]$/u.test(text);
}

describe("the wiki's quotes still appear in the repo files they cite", () => {
  for (const file of wikiFiles()) {
    it(`${file} has only quotes that appear in its declared sources`, () => {
      const markdown = readFileSync(file, "utf8");
      const sources = fileSources(markdown);
      if (sources.length === 0) return; // no repo files declared, nothing to check

      const sourceTexts = sources.map((source) => normalize(sourceText(source)));
      const body = withoutCodeBlocks(withoutFrontmatter(markdown));
      const quotes = quotedStrings(body)
        .map(normalize)
        .filter(
          (quote) => quote.length >= MIN_QUOTE_CHARS && hasQuoteShape(quote),
        );
      const failures = quotes.filter(
        (quote) =>
          !sourceTexts.some((text) => text.includes(quote)) &&
          !ALLOWED_EXTERNAL_QUOTES.some(
            (allowed) => normalize(allowed) === quote,
          ),
      );
      expect(failures, describeFailures(file, sources, failures)).toEqual([]);
    });
  }
});

describe("the drift detector itself works", () => {
  it("catches a deliberately wrong quote (self-test)", () => {
    // A made-up, wrong version of a real quote from lib/prose.ts. The real
    // source says "A single <br> is only a line wrap". This fake quote says
    // "JUST" and drops the angle brackets, so it must NOT be found in the
    // source. If it ever IS found, something about the check is broken.
    const drifted = "A single br tag is JUST a line wrap";
    const source = normalize(sourceText("lib/prose.ts"));
    expect(source.includes(normalize(drifted))).toBe(false);
  });
});

/** Turn unmatched quotes into a readable list for the failure message. */
function describeFailures(
  file: string,
  sources: string[],
  failures: string[],
): string {
  if (failures.length === 0) return "";
  const lines = failures.map((quote) => `  - "${quote}"`);
  return `${file}: ${failures.length} quote(s) do not appear in any declared source (${sources.join(", ")}). If the quote is from outside the repo, add it to ALLOWED_EXTERNAL_QUOTES in scripts/wiki-quote-drift.test.ts. If it should match a repo file, fix the wiki line.\n${lines.join("\n")}`;
}
