import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import {
  chapterSummarySchema,
  type ChapterSummaryOutput,
  type ParsedChapter,
} from "./schemas";

export const SUMMARY_MODEL_ID = "gemini-3.5-flash-lite";

export interface SummarizeChapterOptions {
  modelId?: string;
  /** Cap on chapter text sent to the model, to stay within free-tier limits. */
  maxChars?: number;
}

/**
 * Generates a Zod-validated structured summary for a single chapter.
 */
export async function summarizeChapter(
  chapter: ParsedChapter,
  options: SummarizeChapterOptions = {}
): Promise<ChapterSummaryOutput> {
  const maxChars = options.maxChars ?? 60_000;

  const excerpt =
    chapter.rawText.length > maxChars
      ? `${chapter.rawText.slice(0, maxChars)}\n\n[Truncated for summarization]`
      : chapter.rawText;

  const { output } = await generateText({
    model: google(options.modelId ?? SUMMARY_MODEL_ID),
    output: Output.object({
      schema: chapterSummarySchema,
      name: "ChapterSummary",
      description:
        "Structured overview, key takeaways, and core concepts extracted from a book chapter.",
    }),
    system:
      "You are a precise technical and literary synthesis engine. Ground every takeaway and concept strictly in the provided chapter text. Do not invent facts.",
    prompt: [
      `Chapter ${chapter.chapterNumber}: ${chapter.title}`,
      chapter.startPage !== null
        ? `Pages: ${chapter.startPage}–${chapter.endPage ?? chapter.startPage}`
        : null,
      "",
      excerpt,
    ]
      .filter((line): line is string => line !== null)
      .join("\n"),
  });

  return chapterSummarySchema.parse(output);
}