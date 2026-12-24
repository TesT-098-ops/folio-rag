import type { ParsedChapter } from "./schemas";

export interface TextChunk {
  chapterNumber: number;
  chapterTitle: string;
  chunkIndex: number;
  pageNumber: number | null;
  content: string;
  tokenCount: number;
}

export interface ChunkOptions {
  /** Approximate max characters per chunk (default: 1800 ~ 450 tokens). */
  maxChars?: number;
  /** Character overlap carried from the previous chunk (default: 240). */
  overlapChars?: number;
}

/**
 * Rough token estimator for English/technical prose.
 */
export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.trim().length / 4));
}

/**
 * Picks where to end a chunk that starts at `start`: after a sentence if
 * possible, else at a line break, else at a space.
 */
function findBreak(text: string, start: number, maxChars: number): number {
  const window = text.slice(start, start + maxChars + 1);
  const min = Math.floor(maxChars / 2);

  let sentenceEnd = -1;
  for (const match of window.matchAll(/[.!?]["’”)]?\s/g)) {
    const end = match.index + match[0].length;
    if (end <= maxChars) sentenceEnd = end;
  }
  if (sentenceEnd >= min) return start + sentenceEnd;

  const line = window.lastIndexOf("\n");
  if (line >= min) return start + line;

  const space = window.lastIndexOf(" ");
  return start + (space > 0 ? space : maxChars);
}

/** Splits text into overlapping pieces that start and end between words. */
function splitText(text: string, maxChars: number, overlapChars: number): string[] {
  const pieces: string[] = [];
  let start = 0;

  while (text.length - start > maxChars) {
    const end = findBreak(text, start, maxChars);
    pieces.push(text.slice(start, end));

    // Step back for overlap, then move forward to the next word boundary
    const back = Math.max(start + 1, end - overlapChars);
    const gap = text.slice(back - 1, end).search(/\s/);
    start = gap === -1 ? end : back + gap;
  }
  pieces.push(text.slice(start));

  return pieces.map((piece) => piece.trim()).filter(Boolean);
}

/**
 * Splits a parsed chapter into overlapping chunks. Each page is split on its
 * own, so a chunk's page number is exact.
 */
export function chunkChapter(
  chapter: ParsedChapter,
  options: ChunkOptions = {}
): TextChunk[] {
  const maxChars = options.maxChars ?? 1800;
  const overlapChars = Math.min(options.overlapChars ?? 240, Math.floor(maxChars / 4));
  const pages = chapter.pages ?? [
    { pageNumber: chapter.startPage, content: chapter.rawText },
  ];

  return pages
    .flatMap((page) =>
      splitText(page.content, maxChars, overlapChars).map((content) => ({
        pageNumber: page.pageNumber,
        content,
      }))
    )
    .map((piece, chunkIndex) => ({
      chapterNumber: chapter.chapterNumber,
      chapterTitle: chapter.title,
      chunkIndex,
      pageNumber: piece.pageNumber,
      content: piece.content,
      tokenCount: estimateTokens(piece.content),
    }));
}