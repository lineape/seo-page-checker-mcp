---
wiki-standard: v1
name: html-and-dom
description: "How a web page is structured: tags forming a tree, <head> vs <body>, and how code reads it."
type: topic
sources:
  - url: https://developer.mozilla.org/en-US/docs/Web/HTML
    retrieved: 2026-08-01
  - url: https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Introduction
    retrieved: 2026-08-01
  - url: file:lib/dom.ts
    retrieved: 2026-08-01
---

# HTML and the DOM: how a web page is structured

> How a web page is structured: tags forming a tree, <head> vs <body>, and how code reads it.

## What HTML is

HTML is the language web pages are written in. MDN, the web's main reference for these technologies, defines it in one sentence:

> "HTML (HyperText Markup Language) is the most basic building block of the Web. It defines the meaning and structure of web content."

Every page you open in a browser is a document written in HTML. This repo's vocabulary file, `CONTEXT.md`, says the same thing more simply: "HTML — the language web pages are written in."

When you visit a page, your browser downloads its HTML as plain text. The browser then reads that text and shows you the page.

## Tags and their content

HTML is made of **tags**. A tag is a name written between the signs `<` and `>`, like `<h1>` or `<p>`. MDN explains what they do:

> "HTML uses "markup" to annotate text, images, and other content for display in a Web browser. HTML markup includes special "elements" such as `<head>`, `<title>`, `<body>`, ... `<p>`, ... `<img>` ..."

And how a tag looks:

> "An HTML element is set off from other text in a document by "tags", which consist of the element name surrounded by `<` and `>`."

An **element** is a tag plus the content it contains. For example:

```html
<h1>Our widgets</h1>
```

The opening tag `<h1>`, the text "Our widgets", and the closing tag `</h1>` together form one element. Elements also carry **attributes** — extra pieces of information written inside the opening tag. For example, an image element uses an `alt` attribute to describe the picture:

```html
<img src="/logo.png" alt="Widgets Ltd logo">
```

## The DOM: the tree a program reads

A browser turns the HTML text into a structure called the **DOM** (Document Object Model). MDN defines it like this:

> "The Document Object Model (DOM) connects web pages to scripts or programming languages by representing the structure of a document—such as the HTML representing a web page—in memory."

The DOM is shaped like a tree:

> "The DOM represents a document with a logical tree. Each branch of the tree ends in a node, and each node contains objects."

Imagine a family tree drawn on its side. The whole page is at the top. Below it are the two main branches, `<head>` and `<body>`. Below those are their children — the headings, paragraphs, and images. MDN adds:

> "When a web browser parses an HTML document, it builds a DOM tree and then uses it to display the document."

**Parse** is the word for reading HTML text and building the tree from it.

## The head and the body

Every page has two main parts. `CONTEXT.md` describes them as:

> "the `<head>` (page metadata) and the `<body>` (the visible page)."

- The **`<head>`** holds information about the page that readers never see: the title, the meta tags, the canonical link. Search engines read these. See [[head-and-meta]].
- The **`<body>`** holds the visible page: the headings, paragraphs, images, and links a person sees and reads.

The difference matters for this repo. The two tools read different things. The tool `inspect_page` reads mostly the `<head>`. The tool `check_readability` reads the writing in the `<body>`.

## Why the tools parse HTML into a DOM

Code has no eyes. It cannot look at the page shown on screen, the way a person does. It reads the DOM tree instead. `CONTEXT.md` states this plainly: "Code cannot "see" a page like a person; it reads this tree instead."

That is why this server never works with the raw HTML text for a long time. The header of `lib/dom.ts` explains:

> "The checks work against a web page's structure (the DOM — the tree of titles, paragraphs, links and images that makes up a page). But this server is NOT a browser."

So the server first turns the fetched HTML text into a DOM tree. Then it reads the tree to answer its questions. [[jsdom]] is the library that builds the tree. [[the-dom-seam]] explains how the two are kept apart.

This page deliberately does not cover two things. **CSS** changes how a page looks. **JavaScript** changes what a page does.

MDN lists both as separate technologies. "Other technologies besides HTML are generally used to describe a web page's appearance/presentation (CSS) or functionality/behavior (JavaScript)." This repo's tools read the HTML structure only. They do not run JavaScript or measure styling.

## Sources

- MDN, "HTML: HyperText Markup Language" — https://developer.mozilla.org/en-US/docs/Web/HTML (retrieved 2026-08-01)
- MDN, "Document Object Model (DOM)" — https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Introduction (retrieved 2026-08-01)
- This repo's `lib/dom.ts` (retrieved 2026-08-01)

## Related

- [[jsdom]] — the library that builds the DOM from an HTML string on a server
- [[the-dom-seam]] — the small contract that keeps the checks apart from jsdom
- [[head-and-meta]] — what lives in the <head>, the part search engines read

## Summary

A web page is a document written in HTML, made of tags that surround content. A browser reads that text and builds the DOM. The DOM is a tree of the page's structure. Its two main branches are the `<head>` and the `<body>`.

Code cannot see a rendered page. So this server parses the fetched HTML into a DOM and reads the tree instead. Everything both tools return — the SEO snapshot and the readability findings — comes from reading that tree.
