import { z } from "zod";

export const coreConceptSchema = z.object({
  term: z.string().min(1),
  definition: z.string().min(1),
});

export const chapterSummarySchema = z.object({
  overview: z.string().min(1),
  keyTakeaways: z.array(z.string().min(1)).min(1),
  coreConcepts: z.array(coreConceptSchema),
});

export type ChapterSummaryOutput = z.infer<typeof chapterSummarySchema>;

export interface ParsedChapter {
  chapterNumber: number;
  title: string;
  rawText: string;
  startPage: number | null;
  endPage: number | null;
  /** Per-page text, used by the chunker for exact page numbers. */
  pages?: Array<{ pageNumber: number; content: string }>;
}

export interface ParsedBook {
  title: string;
  author: string | null;
  format: "pdf" | "epub";
  totalPages: number | null;
  chapters: ParsedChapter[];
}