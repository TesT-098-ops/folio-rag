"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"

import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "@/lib/limits"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

export function UploadForm() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const file = data.get("file")
    if (file instanceof File && file.size > MAX_UPLOAD_BYTES) {
      setError(`File must be ${MAX_UPLOAD_MB} MB or smaller`)
      return
    }
    setBusy(true)
    setError(null)

    try {
      const response = await fetch("/api/books", {
        method: "POST",
        body: data,
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        // The route returns either a message or per-field validation errors
        setError(
          typeof body?.error === "string"
            ? body.error
            : (body?.error?.file?.[0] ?? "Upload failed")
        )
        return
      }
      form.reset()
      router.refresh() // Re-runs the server page to show the new book
    } catch {
      setError("Could not reach the server")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          type="file"
          name="file"
          accept="application/pdf"
          aria-label="PDF file"
          required
          disabled={busy}
        />
        <Button type="submit" disabled={busy}>
          {busy ? "Processing…" : "Upload"}
        </Button>
      </div>
      <p className="text-muted-foreground text-xs">PDF up to {MAX_UPLOAD_MB} MB</p>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </form>
  )
}