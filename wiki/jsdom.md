---
wiki-standard: v1
name: jsdom
description: The library that turns a string of HTML into a DOM on a server, without opening a browser.
type: topic
sources:
  - url: https://github.com/jsdom/jsdom
    retrieved: 2026-08-01
  - url: https://www.npmjs.com/package/jsdom
    retrieved: 2026-08-01
  - url: file:lib/nodeDom.ts
    retrieved: 2026-08-01
---

# jsdom: a browser inside the server

> The library that turns a string of HTML into a DOM on a server, without opening a browser.

## The problem: code has no eyes and no browser

When a person visits a page, a browser reads the HTML, builds the page's structure, and shows it on screen. A program on a server cannot do any of that. It receives the page as a long string of text. It cannot see anything.

This server runs on **Node.js** — the program that runs JavaScript outside a browser. Node.js is powerful, but it has no browser and no DOM. MDN notes:

> "For example, Node.js runs JavaScript programs on a computer, but provides a different set of APIs, and the DOM API is not a core part of the Node.js runtime."

In other words, the tree structure from [[html-and-dom]] is not already there. The server must build it itself. That is the job of jsdom.

## What jsdom does

**jsdom** is a library — a ready-made package of code that this repo installs and uses. Its own README describes it in one line:

> "jsdom is a pure-JavaScript implementation of many web standards, notably the WHATWG DOM and HTML Standards, for use with Node.js."

"Pure JavaScript" means jsdom is only code — it does not need a separate browser program installed. It reads an HTML string and builds a DOM document in the computer's memory. The repo file `lib/nodeDom.ts` says exactly that:

> "The real "browser" for our server: a library called jsdom that can read HTML and build a DOM document in memory, with no window on screen."

The "window" never appears — jsdom builds the structure and holds it in memory, where the checks can read it.

The project's goal is larger than this repo's use of it:

> "In general, the goal of the project is to emulate enough of a subset of a web browser to be useful for testing and scraping real-world web applications."

This repo uses jsdom to read pages one at a time, not in bulk. But the same idea applies. A page is read the way a browser would read it, without a browser running.

## Why it exists

jsdom exists because real browsers are large and slow, and they are unnecessary for many tasks. This server runs as a single small function on a hosting platform. It does not need to show the page on screen. It needs the page's structure.

And jsdom never shows anything. Its README says "jsdom does not have the capability to render visual content." The tools in this repo read only text and counts from the structure. So jsdom is exactly enough.

It is also widely used. npm is the package registry for JavaScript libraries. Its page shows jsdom at version 30.0.1, with over 83 million downloads per week, under an MIT license. That popularity means it is well tested and stays up to date with the web standards.

## What "window" and "DOMParser" mean in this repo

The jsdom README describes the simplest use:

> "Pass the constructor a string. You will get back a `JSDOM` object, which has a number of useful properties, notably `window`."

A **window** is the object that stands for a browser window in jsdom. A real browser window holds the whole page inside it; jsdom's window holds the DOM document.

In this repo, `lib/nodeDom.ts` does exactly the README's recommended pattern:

```ts
const { window } = new JSDOM("");
return {
  parse: (markup, type) =>
    new window.DOMParser().parseFromString(markup, type),
};
```

**DOMParser** is the browser's own tool for turning an HTML string into a DOM document. It is part of jsdom, so the checks get a DOM that matches what a real browser would produce. The file's header makes the point:

> "Anything a real browser would give us — DOMParser, the text-walker — jsdom provides, so the checks run exactly as they would in a browser."

## Node on the server

jsdom is built "for use with Node.js" — it runs where the server code runs, not in a browser. This repo's README states the requirement: "You need Node.js 20 or newer." The chain is simple. The page arrives as HTML text. jsdom runs under Node and builds the DOM in memory. Then the checks read the tree.

This page deliberately does not cover two things. One is browser automation, which controls a real browser to click and fill forms. The other is testing frameworks, which run tests inside a simulated browser. And jsdom can support both uses, but this repo uses it for one job only: reading a page's structure.

## Sources

- jsdom, "jsdom" README — https://github.com/jsdom/jsdom (retrieved 2026-08-01)
- npm, "jsdom" package page — https://www.npmjs.com/package/jsdom (retrieved 2026-08-01)
- This repo's `lib/nodeDom.ts` (retrieved 2026-08-01)

## Related

- [[html-and-dom]] — the DOM tree that jsdom builds from HTML text
- [[the-dom-seam]] — why the checks meet jsdom only through one small contract

## Summary

jsdom is a library that reads an HTML string and builds a DOM document in the computer's memory. It exists because server code has no browser and no DOM, yet needs the page's structure to answer questions. In this repo, `lib/nodeDom.ts` uses jsdom's window and DOMParser. So the checks read pages exactly as a real browser would. The server never shows the page on screen — it only reads the tree.
