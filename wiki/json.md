---
wiki-standard: v1
name: json
description: "The text format every message travels in: objects, arrays, strings, numbers — and how to read one."
type: topic
sources:
  - url: https://www.json.org/json-en.html
    retrieved: 2026-08-01
  - url: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON
    retrieved: 2026-08-01
  - url: file:api/mcp.ts
    retrieved: 2026-08-01
  - url: file:lib/headSnapshot.ts
    retrieved: 2026-08-01
  - url: file:lib/finders.ts
    retrieved: 2026-08-01
---

# JSON: the text every message travels in

> The text format every message travels in: objects, arrays, strings, numbers — and how to read one.

## What JSON is

JSON (pronounced like the name "Jason") stands for JavaScript Object Notation. The format's official home page defines it in one sentence:

> "JSON (JavaScript Object Notation) is a lightweight data-interchange format. It is easy for humans to read and write. It is easy for machines to parse and generate."

"Data-interchange format" means: *the way two programs write information down so the other can read it back*. JSON is that writing for almost every program on the internet, including every message in MCP. It is only plain text with a few simple punctuation rules — nothing more. That is the key idea: both a person and a computer can look at the same text. They both agree on what it says.

## Two structures, four kinds of value

Everything in JSON is one of two shapes, described on the json.org page as "a collection of name/value pairs" and "an ordered list of values".

**An object — curly braces `{ }` — is a collection of named values.** Each name is followed by a colon, and pairs are separated by commas:

> "An _object_ is an unordered set of name/value pairs. An object begins with `{` left brace and ends with `}` right brace. Each name is followed by `:` colon and the name/value pairs are separated by `,` comma."

```json
{ "title": "About Our Company", "canonical": "https://example.com/about" }
```

Read this aloud as: "the title is 'About Our Company', the canonical is 'https://example.com/about'". An object answers the question *"what are the named things, and what is each one?"*

**An array — square brackets `[ ]` — is an ordered list of values.** Values are separated by commas:

> "An _array_ is an ordered collection of values. An array begins with `[` left bracket and ends with `]` right bracket. Values are separated by `,` comma."

```json
["About Our Company", "Our Story", "Our Team"]
```

An array answers the question *"what is in this list, in order?"*

**The values inside both are of four kinds**, per the spec: "A value can be a _string_ in double quotes, or a _number_, or true or false or null, or an _object_ or an _array_. These structures can be nested."

- **String** — text in double quotes: `"About Our Company"`
- **Number** — a count or measurement with no quotes: `28`
- **true / false** — a yes/no answer, no quotes: `true`
- **null** — "nothing here", no quotes: `null`

Objects and arrays can sit inside other objects and arrays as deep as needed — that is what "nested" means. A full page of answers is only these four value kinds placed inside each other.

## The few rules worth knowing

Two rules cover almost every mistake beginners make. From the MDN reference:

> "Property names must be double-quoted strings; trailing commas are forbidden."

So every name — and every piece of text — is wrapped in double quotes (`"`), not single quotes. And the last item in an object or array has no comma after it. And from json.org, spacing is free:

> "Whitespace can be inserted between any pair of tokens."

That is why the answers in this repo can be printed with every field on its own line, indented. It is the same information, simply easier for a human to read.

## Why everything here travels as JSON

Every message in MCP — the client's `tools/list` and `tools/call` requests, and every tool's answer — is JSON text. This repo is no exception. When `inspect_page` finishes, `api/mcp.ts` takes the answer and writes it out as JSON before returning it:

```ts
return {
  content: [{ type: "text", text: JSON.stringify(head, null, 2) }],
};
```

`JSON.stringify` means "turn this answer into JSON text". The `null` and `2` are the instruction to indent by two spaces. The server deliberately prints the answer on multiple lines. The person at the other end is a human reading it in a chat window. The result travels back to the assistant inside a `content` block of type `"text"`.

## Reading a real answer

The shape of `inspect_page`'s answer is documented in `lib/headSnapshot.ts`. The file's own words: "a snapshot of a page's on-page SEO foundation — Title, meta description, canonical, Open Graph tags, robots meta, heading outline, and image-alt coverage — as one stable JSON shape." For a made-up page, the answer looks like this. The field names are exactly the ones the file documents:

```json
{
  "url": "https://example.com/about",
  "title": "About Our Company",
  "metaDescription": "Who we are and what we do.",
  "canonical": "https://example.com/about",
  "ogTags": [
    { "property": "og:title", "content": "About Our Company" },
    { "property": "og:image", "content": "https://example.com/logo.png" }
  ],
  "robotsMeta": "index, follow",
  "headingOutline": {
    "h1": 1,
    "h2": 3,
    "h3": 0,
    "h4": 0,
    "h5": 0,
    "h6": 0,
    "headings": ["About Our Company", "Our Story", "Our Team", "Contact Us"]
  },
  "imageAltCoverage": {
    "total": 5,
    "imagesMissingAlt": 1,
    "missingAltSources": ["https://example.com/team-photo.jpg"]
  }
}
```

Reading it top to bottom:

- The outer `{ }` is one object: the whole answer. Its named values are `url`, `title`, `metaDescription`, and so on — all strings except where noted.
- `ogTags` is an array — note the `[ ]`. Its two items are objects, each pairing a `property` name with a `content` value. An array of objects is how the page lists all its Open Graph tags.
- `headingOutline` is an object inside the outer object: six numbers (h1 through h6) plus a `headings` array of strings. The counts are numbers — `"h1": 1` — while the visible heading texts are strings in the array.
- `imageAltCoverage` holds numbers (`total`, `imagesMissingAlt`) and a `missingAltSources` array of strings — the actual image addresses, so the problem is findable.

The other tool's answer is an array of objects instead of a single object. The file `lib/finders.ts` describes its findings: "Each returns every offending sentence or paragraph, located and measured, so the reader can fix the text itself." One finding, shaped by the `Finding` interface:

```json
[
  {
    "finder": "sentence_length",
    "paragraphIndex": 0,
    "sentenceIndex": 2,
    "text": "We provide end-to-end solutions that streamline every step of your workflow from first contact to final delivery.",
    "measured": 28,
    "limit": 20
  }
]
```

This array says: one problem was found. The sentence in paragraph 0, sentence 2 is 28 words long, and the limit is 20 — a sentence to shorten. Numbers are numbers, text is text, and the whole finding is one object in one array.

## Why this matters here

Every SEO answer you read in a chat window is JSON text inside. That includes the head snapshot, the readability findings, and the friendly "couldn't fetch that page" replies. It is printed on several lines on purpose. Learning to read objects, arrays, and the four value kinds means you can read any answer this server produces. You can also read any message in the protocol, without a tool.

## Sources

- `https://www.json.org/json-en.html` — the official description of JSON's structures and value kinds.
- `https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON` — the double-quote and no-trailing-comma rules.
- `file:api/mcp.ts` — `JSON.stringify(head, null, 2)`, which prints the answer on several lines.
- `file:lib/headSnapshot.ts` — the `InspectPageSnapshot` shape behind the worked example.
- `file:lib/finders.ts` — the `Finding` shape behind the readability example.

## Related

- [[mcp]]
- [[streamable-http]]
- [[head-snapshot]]

## Summary

JSON is the plain-text format every MCP message travels in: objects, arrays, and four value kinds. Objects `{ }` pair names with values; arrays `[ ]` list values in order. The value kinds — strings, numbers, true/false, null — nest as deep as needed.

This server writes its answers as JSON, on several lines with two-space indentation, so a person can read them. The `inspect_page` answer is one object with a field per SEO element. The `check_readability` answer is an array of finding objects, each locating and measuring one problem.
