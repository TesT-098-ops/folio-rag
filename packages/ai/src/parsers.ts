import { extractText, getDocumentProxy } from "unpdf";
import type { ParsedBook, ParsedChapter } from "./schemas";

const CHAPTER_HEADING_REGEX =
  /^(?:chapter|part|section)\s+(?:\d+|[ivxlcdm]+)\b[^\n]*/im;

/**
 * Normalizes whitespace while preserving paragraph breaks.
 */
function normalizePageText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Parses a PDF binary buffer into chapter-aware pages with start/end page numbers.
 */
export async function parsePdfBook(
  data: Uint8Array | ArrayBuffer,
  options: { title: string; author?: string | null }
): Promise<ParsedBook> {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const pdf = await getDocumentProxy(bytes);
  const { totalPages, text } = await extractText(pdf, { mergePages: false });

  const pages: Array<{ pageNumber: number; content: string }> = [];
  if (Array.isArray(text)) {
    text.forEach((pageText, idx) => {
      const cleaned = normalizePageText(pageText ?? "");
      if (cleaned.length > 0) {
        pages.push({ pageNumber: idx + 1, content: cleaned });
      }
    });
  } else {
    const cleaned = normalizePageText(text ?? "");
    if (cleaned.length > 0) {
      pages.push({ pageNumber: 1, content: cleaned });
    }
  }

  const chapters = groupPagesIntoChapters(pages);

  return {
    title: options.title,
    author: options.author ?? null,
    format: "pdf",
    totalPages: totalPages ?? pages.length,
    chapters,
  };
}

/**
 * Groups parsed pages into chapters using heading heuristics, with a single
 * fallback chapter when no explicit chapter markers are detected.
 */
function groupPagesIntoChapters(
  pages: Array<{ pageNumber: number; content: string }>
): ParsedChapter[] {
  if (pages.length === 0) {
    return [];
  }

  const chapters: ParsedChapter[] = [];
  let current: {
    title: string;
    parts: string[];
    startPage: number;
    endPage: number;
  } | null = null;

  for (const page of pages) {
    const match = page.content.match(CHAPTER_HEADING_REGEX);

    if (match) {
      if (current) {
        chapters.push({
          chapterNumber: chapters.length + 1,
          title: current.title,
          rawText: current.parts.join("\n\n"),
          startPage: current.startPage,
          endPage: current.endPage,
        });
      }

      current = {
        title: match[0].trim().slice(0, 160),
        parts: [page.content],
        startPage: page.pageNumber,
        endPage: page.pageNumber,
      };
    } else if (!current) {
      current = {
        title: "Full Document",
        parts: [page.content],
        startPage: page.pageNumber,
        endPage: page.pageNumber,
      };
    } else {
      current.parts.push(page.content);
      current.endPage = page.pageNumber;
    }
  }

  if (current) {
    chapters.push({
      chapterNumber: chapters.length + 1,
      title: current.title,
      rawText: current.parts.join("\n\n"),
      startPage: current.startPage,
      endPage: current.endPage,
    });
  }

  return chapters;
}