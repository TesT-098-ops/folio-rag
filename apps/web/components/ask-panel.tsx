"use client"

import { useState, type FormEvent } from "react"

import { RetrievalInspector } from "@/components/retrieval-inspector"
import type { RetrievedChunk } from "@workspace/ai"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Textarea } from "@workspace/ui/components/textarea"

type StreamLine =
  | { type: "sources"; sources: RetrievedChunk[] }
  | { type: "text"; text: string }
  | { type: "done" }
  | { type: "error"; error: string }

// Matches [1] as well as grouped citations like [1, 2]
const CITATION = /(\[\d+(?:\s*,\s*\d+)*\])/g

export function AskPanel({ bookId }: { bookId: string }) {
  const [question, setQuestion] = useState("")
  const [limit, setLimit] = useState(6)
  const [answer, setAnswer] = useState("")
  const [sources, setSources] = useState<RetrievedChunk[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleLine(data: StreamLine) {
    if (data.type === "sources") setSources(data.sources)
    if (data.type === "text") setAnswer((previous) => previous + data.text)
    if (data.type === "error") setError(data.error)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setAnswer("")
    setSources([])
    setSelected(null)

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: question, bookIds: [bookId], limit }),
      })
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => null)
        setError(typeof body?.error === "string" ? body.error : "Request failed")
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""
      let finished = false

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        // A network piece can end mid-line, so keep the last part for later
        const lines = buffer.split("\n")
        buffer = lines.pop() ?? ""
        for (const line of lines) {
          if (!line) continue
          const data = JSON.parse(line) as StreamLine
          if (data.type === "done" || data.type === "error") finished = true
          handleLine(data)
        }
      }
      if (!finished) setError("The answer was cut off. Try again.")
    } catch {
      setError("Could not reach the server")
    } finally {
      setBusy(false)
    }
  }

  const source = selected === null ? undefined : sources[selected - 1]

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <Textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask a question about this book"
          aria-label="Question"
          maxLength={1000}
          required
        />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={busy || !question.trim()}>
            {busy ? "Answering…" : "Ask"}
          </Button>
          <label className="text-muted-foreground flex items-center gap-2 text-sm">
            Chunks to retrieve
            <select
              value={limit}
              onChange={(event) => setLimit(Number(event.target.value))}
              className="bg-background rounded-md border p-1"
            >
              {[3, 6, 10].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
      </form>

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}

      {answer && (
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {answer.split(CITATION).map((part, i) => {
            // With one capture group, the odd-numbered parts are the citations
            if (i % 2 === 0) return part
            return part.match(/\d+/g)!.map((match) => {
              const n = Number(match)
              return (
                <button
                  key={`${i}-${n}`}
                  type="button"
                  onClick={() => setSelected(n)}
                  disabled={!sources[n - 1]}
                  className="text-primary mx-0.5 cursor-pointer underline"
                >
                  [{n}]
                </button>
              )
            })
          })}
        </p>
      )}

      {source && (
        <Card>
          <CardHeader>
            <CardTitle>
              [{selected}] {source.chapterTitle}, page {source.pageNumber ?? "unknown"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm whitespace-pre-wrap">
            {source.content}
          </CardContent>
        </Card>
      )}

      {sources.length > 0 && <RetrievalInspector sources={sources} />}
    </div>
  )
}