/**
 * WHAT THIS FILE IS
 * -----------------
 * Sentence splitting for the readability check. Given one paragraph of text,
 * it returns the list of sentences inside it.
 *
 * This is written by hand and deterministic on purpose. We never use the
 * browser's built-in "Intl.Segmenter" sentence splitter because its answer
 * can change between systems and versions — and our readability scores would
 * change with it. Written by hand means the same input always gives the same
 * output, everywhere.
 */

/**
 * Words whose trailing period is an abbreviation dot, not the end of a
 * sentence ("Mr." or "e.g." should NOT split the sentence). The list is stored
 * without its final period and matched case-insensitively.
 */
const ABBREVIATIONS = new Set([
  "mr",
  "mrs",
  "ms",
  "dr",
  "prof",
  "st",
  "jr",
  "sr",
  "vs",
  "etc",
  "e.g",
  "i.e",
  "no",
  "approx",
  "dept",
  "fig",
  "al",
]);

/**
 * Where a sentence might end: one or more end-punctuation marks, optionally
 * followed by a closing quote or bracket, then whitespace, then something that
 * starts the next sentence (a capital letter, digit, or opening quote).
 * "(?=...)" is a look-ahead: it checks what comes next without consuming it.
 */
const BOUNDARY = /([.!?…]+["”'’)\]]*)\s+(?=[\p{Lu}\d"“'‘([])/gu;

/**
 * Split one paragraph of text into sentences. Whitespace is collapsed first;
 * returned sentences are trimmed and keep their punctuation.
 *
 * A possible boundary is skipped when it is a bare single period after a known
 * abbreviation ("Dr. Smith") or a lone capital letter (initials: "J. R. R.
 * Tolkien"). The skip never applies to "!", "?", "…", or runs of punctuation
 * ("Oh no! Really." still splits). Text with no end punctuation at all is one
 * sentence if it contains a word, otherwise none.
 */
export function segmentSentences(text: string): string[] {
  const collapsed = text.replace(/\s+/g, " ").trim();
  if (!collapsed) return [];

  const sentences: string[] = [];
  let start = 0;
  for (const match of collapsed.matchAll(BOUNDARY)) {
    const index = match.index ?? 0;
    const terminators = match[1] ?? "";
    if (terminators === ".") {
      const before = collapsed.slice(start, index);
      const lastToken = (before.split(/\s+/).pop() ?? "").replace(
        /^["“'‘([]+/u,
        "",
      );
      if (
        ABBREVIATIONS.has(lastToken.toLowerCase()) ||
        /^\p{Lu}$/u.test(lastToken)
      ) {
        continue;
      }
    }
    sentences.push(collapsed.slice(start, index + terminators.length));
    start = index + match[0].length;
  }

  const rest = collapsed.slice(start).trim();
  if (rest) sentences.push(rest);
  return sentences;
}

/**
 * How many words are in one sentence. A "word" is any chunk containing a
 * letter or digit, so a lone dash or pipe never counts as a word.
 */
export function countWords(sentence: string): number {
  const tokens = sentence.trim().split(/\s+/);
  return tokens.filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
}
