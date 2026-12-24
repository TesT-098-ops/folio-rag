import type { RetrievedChunk } from "@workspace/ai"
import { Badge } from "@workspace/ui/components/badge"

/** Length of the text that `previous` ends with and `next` starts with. */
function overlapLength(previous: string, next: string) {
  for (let n = Math.min(previous.length, next.length); n >= 20; n--) {
    if (previous.endsWith(next.slice(0, n))) return n
  }
  return 0
}

export function RetrievalInspector({ sources }: { sources: RetrievedChunk[] }) {
  const totalTokens = sources.reduce((sum, s) => sum + s.tokenCount, 0)

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-medium">Retrieval Inspector</h2>
      <p className="text-muted-foreground text-xs">
        {sources.length} chunks · about {totalTokens} tokens sent as context
      </p>

      {sources.map((source, i) => {
        const previous = sources.find(
          (s) =>
            s.chapterId === source.chapterId &&
            s.chunkIndex === source.chunkIndex - 1
        )
        const overlap = previous
          ? overlapLength(previous.content, source.content)
          : 0

        return (
          <details key={source.chunkId} className="rounded-lg border p-3 text-sm">
            <summary className="cursor-pointer">
              <span className="font-medium">[{i + 1}]</span>{" "}
              <Badge variant="secondary">{source.similarity.toFixed(3)}</Badge>{" "}
              page {source.pageNumber ?? "unknown"} · chunk {source.chunkIndex} ·{" "}
              {source.tokenCount} tokens · {source.content.length} characters
              <span className="bg-muted mt-2 block h-1 rounded-full">
                <span
                  className="bg-primary block h-full rounded-full"
                  style={{ width: `${Math.max(0, source.similarity) * 100}%` }}
                />
              </span>
            </summary>
            <p className="mt-3 border-y border-dashed py-2 whitespace-pre-wrap">
              {overlap > 0 && (
                <mark
                  className="bg-muted text-muted-foreground"
                  title={`Also at the end of chunk ${source.chunkIndex - 1}`}
                >
                  {source.content.slice(0, overlap)}
                </mark>
              )}
              {source.content.slice(overlap)}
            </p>
          </details>
        )
      })}
    </section>
  )
}