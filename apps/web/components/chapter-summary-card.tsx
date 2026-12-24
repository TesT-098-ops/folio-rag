"use client"

import { useState } from "react"

import type { ChapterSummaryOutput } from "@workspace/ai"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

interface ChapterSummaryCardProps {
  chapterId: string
  chapterNumber: number
  title: string
  initialSummary: ChapterSummaryOutput | null
}

export function ChapterSummaryCard({
  chapterId,
  chapterNumber,
  title,
  initialSummary,
}: ChapterSummaryCardProps) {
  const [summary, setSummary] = useState(initialSummary)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function generate() {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/chapters/${chapterId}/summary`, {
        method: "POST",
      })
      const body = await response.json()
      if (!response.ok) {
        setError(body.error ?? "Summarization failed")
        return
      }
      setSummary(body)
    } catch {
      setError("Could not reach the server")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {chapterNumber}. {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {summary ? (
          <>
            <p>{summary.overview}</p>
            <h3 className="font-medium">Key takeaways</h3>
            <ul className="list-disc pl-5">
              {summary.keyTakeaways.map((takeaway) => (
                <li key={takeaway}>{takeaway}</li>
              ))}
            </ul>
            <h3 className="font-medium">Core concepts</h3>
            <dl className="flex flex-col gap-2">
              {summary.coreConcepts.map((concept) => (
                <div key={concept.term}>
                  <dt className="font-medium">{concept.term}</dt>
                  <dd className="text-muted-foreground">{concept.definition}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <Button className="self-start" onClick={generate} disabled={busy}>
            {busy ? "Summarizing…" : "Generate summary"}
          </Button>
        )}
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  )
}