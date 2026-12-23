import { google } from "@ai-sdk/google";
import { embed, embedMany } from "ai";

export const EMBEDDING_MODEL_ID = "gemini-embedding-2";
export const EMBEDDING_DIMENSIONS = 1536;

export interface EmbedChunksOptions {
  batchSize?: number;
  maxRetries?: number;
}

const providerOptions = {
  google: { outputDimensionality: EMBEDDING_DIMENSIONS },
};

/**
 * Generates 1536-dimensional embeddings for a list of text chunks in batches.
 * Preserves input ordering.
 */
export async function embedChunks(
  texts: string[],
  options: EmbedChunksOptions = {}
): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const batchSize = Math.max(1, options.batchSize ?? 64);
  const maxRetries = options.maxRetries ?? 2;
  const model = google.embedding(EMBEDDING_MODEL_ID);
  const vectors: number[][] = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    // gemini-embedding-2 takes the task as a text prefix
    const batch = texts
      .slice(i, i + batchSize)
      .map((text) => `title: none | text: ${text}`);
    const { embeddings } = await embedMany({
      model,
      values: batch,
      providerOptions,
      maxRetries,
    });
    vectors.push(...embeddings);
  }

  return vectors;
}

/**
 * Generates a single 1536-dimensional query embedding for RAG retrieval.
 */
export async function embedQuery(query: string): Promise<number[]> {
  const { embedding } = await embed({
    model: google.embedding(EMBEDDING_MODEL_ID),
    value: `task: search result | query: ${query}`,
    providerOptions,
  });
  return embedding;
}