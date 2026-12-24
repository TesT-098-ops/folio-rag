import { extractText, getDocumentProxy } from "unpdf";
import type { ParsedBook, ParsedChapter } from "./schemas";

// Fallback only: the heading must be a whole line ("Chapter 3" or
// "Chapter 3: Functions"), so sentences that start "Chapter 4." don't match.
const CHAPTER_HEADING_REGEX =
  /^(?:chapter|part)\s+(?:\d+|[ivxlcdm]+)(?:\s*[:.\-–—]\s+\S[^\n]{0,80})?\s*$/im;

type PdfDocument = Awaited<ReturnType<typeof getDocumentProxy>>;
type PageRef = Parameters<PdfDocument["getPageIndex"]>[0];

interface OutlineStart {
  title: string;
  pageNumber: number;
}

/**
 * Reads the top-level PDF bookmarks and resolves each one to a 1-based page.
 */
async function readOutlineStarts(pdf: PdfDocument): Promise<OutlineStart[]> {
  const outline = await pdf.getOutline();
  const starts: OutlineStart[] = [];

  for (const item of outline ?? []) {
    const dest =
      typeof item.dest === "string"
        ? await pdf.getDestination(item.dest)
        : item.dest;
    if (!dest?.[0]) continue;

    const index =
      typeof dest[0] === "number"
        ? dest[0]
        : await pdf.getPageIndex(dest[0] as PageRef);
    starts.push({
      title: item.title.trim().slice(0, 160),
      pageNumber: index + 1,
    });
  }

  return starts.sort((a, b) => a.pageNumber - b.pageNumber);
}

/**
 * Builds chapters from bookmark page ranges. Pages before the first bookmark
 * (cover, copyright) are left out.
 */
function groupPagesByOutline(
  pages: Array<{ pageNumber: number; content: string }>,
  starts: OutlineStart[]
): ParsedChapter[] {
  const chapters: ParsedChapter[] = [];

  starts.forEach((start, i) => {
    const nextStart = starts[i + 1]?.pageNumber ?? Infinity;
    const own = pages.filter(
      (p) => p.pageNumber >= start.pageNumber && p.pageNumber < nextStart
    );
    if (own.length === 0) return;

    chapters.push({
      chapterNumber: chapters.length + 1,
      title: start.title,
      rawText: own.map((p) => p.content).join("\n\n"),
      startPage: own[0]!.pageNumber,
      endPage: own[own.length - 1]!.pageNumber,
      pages: own,
    });
  });

  return chapters;
}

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

  const outlineStarts = await readOutlineStarts(pdf);
  const chapters =
    outlineStarts.length >= 2
      ? groupPagesByOutline(pages, outlineStarts)
      : groupPagesIntoChapters(pages);

  return {
    title: options.title,
    author: options.author ?? null,
    format: "pdf",
    totalPages: totalPages ?? pages.length,
    chapters,
  };
}

function pagesBetween(
  pages: Array<{ pageNumber: number; content: string }>,
  start: number,
  end: number
) {
  return pages.filter((p) => p.pageNumber >= start && p.pageNumber <= end);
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
      pages: pagesBetween(pages, current.startPage, current.endPage),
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
      pages: pagesBetween(pages, current.startPage, current.endPage),
    });
  }

  return chapters;
}
