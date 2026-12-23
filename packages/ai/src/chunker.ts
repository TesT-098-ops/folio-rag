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
 * Splits a parsed chapter into overlapping, paragraph-aware chunks while
 * preserving chapter metadata and estimated page numbers.
 */
export function chunkChapter(
  chapter: ParsedChapter,
  options: ChunkOptions = {}
): TextChunk[] {
  const maxChars = options.maxChars ?? 1800;
  const overlapChars = Math.min(options.overlapChars ?? 240, Math.floor(maxChars / 2));

  const paragraphs = chapter.rawText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return [];
  }

  const chunks: TextChunk[] = [];
  let current = "";
  let totalChars = 0;

  const flush = (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;

    const startOffset = Math.min(totalChars, Math.max(0, chapter.rawText.length - 1));
    const ratio =
      chapter.rawText.length > 0 ? startOffset / chapter.rawText.length : 0;

    let pageNumber: number | null = chapter.startPage;
    if (chapter.startPage !== null && chapter.endPage !== null) {
      pageNumber =
        chapter.startPage +
        Math.round(ratio * (chapter.endPage - chapter.startPage));
    }

    chunks.push({
      chapterNumber: chapter.chapterNumber,
      chapterTitle: chapter.title,
      chunkIndex: chunks.length,
      pageNumber,
      content: trimmed,
      tokenCount: estimateTokens(trimmed),
    });
  };

  for (const para of paragraphs) {
    if (para.length > maxChars) {
      if (current) {
        flush(current);
        current = "";
      }
      for (let i = 0; i < para.length; i += maxChars - overlapChars) {
        const slice = para.slice(i, i + maxChars);
        flush(slice);
        totalChars += slice.length;
      }
      continue;
    }

    const candidate = current ? `${current}\n\n${para}` : para;
    if (candidate.length > maxChars && current) {
      flush(current);
      totalChars += current.length;
      const tail = current.slice(-overlapChars).trim();
      current = tail ? `${tail}\n\n${para}` : para;
    } else {
      current = candidate;
    }
  }

  if (current) {
    flush(current);
  }

  return chunks;
}