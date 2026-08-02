/**
 * WHAT THIS FILE IS
 * -----------------
 * The readability checks themselves: sentence length and sentences per
 * paragraph. Each returns every offending sentence or paragraph, located and
 * measured, so the reader can fix the text itself. The checks are "finders",
 * not graders — they point at problems instead of giving a pass/fail score.
 *
 * Both thresholds come with sensible defaults and can be overridden by a
 * caller. This server just uses the defaults.
 */
import type { ProseBlock } from "./prose";
import { countWords, segmentSentences } from "./segmentation";

/** The two thresholds, and their meaning. */
export interface FinderConfig {
  /** Flag every sentence with more than `maxWords` words. */
  sentence_length: { maxWords: number };
  /** Flag every visual paragraph with more than `maxSentences` sentences. */
  sentences_per_paragraph: { maxSentences: number };
}

export type FinderId = keyof FinderConfig;

/** The settings used when the caller does not specify any. */
export const FINDER_DEFAULTS: FinderConfig = {
  sentence_length: { maxWords: 20 },
  sentences_per_paragraph: { maxSentences: 5 },
};

/**
 * One violation. `paragraphIndex` says which prose block it came from;
 * `sentenceIndex` is the sentence's position inside that block for sentence
 * findings, null for paragraph findings. `text` is the offending text, and
 * `measured`/`limit` are the measured value and the limit it exceeded.
 */
export interface Finding {
  finder: FinderId;
  paragraphIndex: number;
  /** null for paragraph-level findings. */
  sentenceIndex: number | null;
  /**
   * The offending text: the full sentence for sentence findings; for
   * paragraph findings a short excerpt of the first sentence (a very long
   * excerpt is not useful in a chat window).
   */
  text: string;
  /** Word count for sentence findings; sentence count for paragraph findings. */
  measured: number;
  /** The configured limit the measurement exceeded. */
  limit: number;
}

interface Finder {
  id: FinderId;
  run(blocks: ProseBlock[], config: FinderConfig): Finding[];
}

const PARAGRAPH_EXCERPT_CHARS = 100;

/** The two finders. Sentence length reads all prose; the paragraph finder
 *  reads only body <p> blocks — a list or quote is not a paragraph a writer
 *  would rewrite as one. */
const FINDERS: Finder[] = [
  {
    id: "sentence_length",
    run(blocks, config) {
      const { maxWords } = config.sentence_length;
      return blocks.flatMap((block, paragraphIndex) =>
        segmentSentences(block.text).flatMap((sentence, sentenceIndex) => {
          const measured = countWords(sentence);
          if (measured <= maxWords) return [];
          return [
            {
              finder: "sentence_length" as const,
              paragraphIndex,
              sentenceIndex,
              text: sentence,
              measured,
              limit: maxWords,
            },
          ];
        }),
      );
    },
  },
  {
    id: "sentences_per_paragraph",
    run(blocks, config) {
      const { maxSentences } = config.sentences_per_paragraph;
      return blocks.flatMap((block, paragraphIndex) => {
        if (block.source !== "p") return [];
        const sentences = segmentSentences(block.text);
        if (sentences.length <= maxSentences) return [];
        const first = sentences[0] ?? "";
        return [
          {
            finder: "sentences_per_paragraph" as const,
            paragraphIndex,
            sentenceIndex: null,
            text:
              first.length > PARAGRAPH_EXCERPT_CHARS
                ? first.slice(0, PARAGRAPH_EXCERPT_CHARS - 3) + "…"
                : first,
            measured: sentences.length,
            limit: maxSentences,
          },
        ];
      });
    },
  },
];

/**
 * Fill any gaps in a caller's settings with the defaults, and clamp every
 * threshold to a positive whole number. Missing or nonsense values fall back
 * to the default.
 */
export function resolveFinderConfig(partial?: {
  [K in FinderId]?: Partial<FinderConfig[K]>;
}): FinderConfig {
  const positiveInt = (value: number | undefined, fallback: number) => {
    if (value === undefined || !Number.isFinite(value)) return fallback;
    return Math.max(1, Math.floor(value));
  };
  return {
    sentence_length: {
      maxWords: positiveInt(
        partial?.sentence_length?.maxWords,
        FINDER_DEFAULTS.sentence_length.maxWords,
      ),
    },
    sentences_per_paragraph: {
      maxSentences: positiveInt(
        partial?.sentences_per_paragraph?.maxSentences,
        FINDER_DEFAULTS.sentences_per_paragraph.maxSentences,
      ),
    },
  };
}

/**
 * Run both finders over a page's prose blocks. Findings come back in reading
 * order: by paragraph, with a paragraph's own finding after its sentence
 * findings.
 */
export function runFinders(
  blocks: ProseBlock[],
  partial?: Parameters<typeof resolveFinderConfig>[0],
): Finding[] {
  const config = resolveFinderConfig(partial);
  return FINDERS.flatMap((f) => f.run(blocks, config)).sort(
    (a, b) =>
      a.paragraphIndex - b.paragraphIndex ||
      (a.sentenceIndex ?? Infinity) - (b.sentenceIndex ?? Infinity),
  );
}
