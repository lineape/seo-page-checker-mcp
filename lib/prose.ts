/**
 * WHAT THIS FILE IS
 * -----------------
 * Finding the "body prose" of a page: the actual sentences and paragraphs a
 * reader reads. The readability check needs this, and only this — so this file
 * is the part of the body walk that collects prose, kept small on purpose.
 *
 * "Prose" means the visible writing of the page: <p> paragraphs, <li> list
 * items, and <blockquote> quotes. Headings, captions, table cells, code and
 * other bits are NOT prose — a reader does not read them as paragraphs, and
 * grading them as paragraphs would give a nonsense readability score.
 */

/** Which kind of container a prose block came from. */
export type ProseSource = "p" | "li" | "blockquote";

/**
 * One visual paragraph of body prose — the unit the readability check works
 * on. Sourced from <p>, <li>, and <blockquote> only.
 */
export interface ProseBlock {
  /**
   * The nearest prose container, not necessarily the element's own tag: a <p>
   * nested inside a <blockquote> reports "blockquote", so quote prose is never
   * graded as a body paragraph.
   */
  source: ProseSource;
  /** The block's visible text, with extra whitespace collapsed to single spaces. */
  text: string;
  /** True when a double-<br> split this block out of one larger element. */
  brSplit: boolean;
}

/**
 * Turn a page's DOM document into its list of prose blocks, in page order.
 * The caller already turned the HTML into a document; this function only
 * walks the body. It never parses HTML itself. An empty or prose-free page
 * gives an empty list.
 */
export function proseBlocksOf(document: Document): ProseBlock[] {
  return collectProse(document.body);
}

const PROSE_TAGS = new Set<ProseSource>(["p", "li", "blockquote"]);

/** Subtrees that are never prose — skipped whole, nested prose included. */
const NON_PROSE_SUBTREES = new Set([
  "pre",
  "code",
  "figcaption",
  "table",
  "script",
  "style",
]);

/** Collect all prose blocks in the body, in document order. */
function collectProse(body: Element, blocks: ProseBlock[] = []): ProseBlock[] {
  scanForProse(body, null, blocks);
  return blocks;
}

function scanForProse(
  node: Element,
  context: ProseSource | null,
  blocks: ProseBlock[],
): void {
  for (const el of Array.from(node.children)) {
    const tag = el.tagName.toLowerCase();
    if (NON_PROSE_SUBTREES.has(tag)) continue;
    if (PROSE_TAGS.has(tag as ProseSource)) {
      // The nearest enclosing prose container wins over the element's own tag.
      const source = context ?? (tag as ProseSource);
      const { texts, brSplit } = visualParagraphs(el);
      for (const text of texts) blocks.push({ source, text, brSplit });
      scanForProse(el, source, blocks);
    } else {
      scanForProse(el, context, blocks);
    }
  }
}

/**
 * One prose element's own text, split into visual paragraphs. Two or more
 * <br> tags in a row ("double <br>") separate paragraphs — a reader sees
 * separate paragraphs there, so we report separate paragraphs. A single <br>
 * is only a line wrap and contributes only a space. Nested prose elements and
 * non-prose subtrees are hard boundaries: their text is excluded here, and any
 * text after them starts a new paragraph.
 */
function visualParagraphs(el: Element): { texts: string[]; brSplit: boolean } {
  const texts: string[] = [];
  let current = "";
  let brRun = 0;
  let brSplit = false;

  const flush = () => {
    const text = collapse(current);
    if (text) texts.push(text);
    current = "";
    brRun = 0;
  };

  const visit = (node: Node) => {
    // Literal 3 = TEXT_NODE — identical in every DOM, so our seam doesn't
    // need to carry the constant.
    if (node.nodeType === 3) {
      const t = node.textContent ?? "";
      if (!t.trim()) return; // whitespace between tags: not text, not a break
      if (brRun >= 2) {
        flush();
        brSplit = true;
      }
      brRun = 0;
      // Space-join across node boundaries so words are never fused together.
      current += " " + t;
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = (node as Element).tagName.toLowerCase();
    if (tag === "br") {
      brRun += 1;
      current += " ";
      return;
    }
    if (
      PROSE_TAGS.has(tag as ProseSource) ||
      NON_PROSE_SUBTREES.has(tag) ||
      tag === "ul" ||
      tag === "ol"
    ) {
      flush();
      return;
    }
    for (const child of Array.from(node.childNodes)) visit(child);
  };

  for (const child of Array.from(el.childNodes)) visit(child);
  flush();
  return { texts, brSplit: brSplit && texts.length > 1 };
}

/** Collapse runs of whitespace to single spaces and trim the ends. */
function collapse(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}
