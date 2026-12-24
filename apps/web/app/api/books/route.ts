import { z } from "zod"

import { ingestPdf } from "@/lib/ingest"
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "@/lib/limits"

const uploadSchema = z.object({
  file: z
    .file()
    .min(1, "File is empty")
    .max(MAX_UPLOAD_BYTES, `File must be ${MAX_UPLOAD_MB} MB or smaller`)
    .mime("application/pdf", "Only PDF files are supported for now"),
})

export async function POST(request: Request) {
  const formData = await request.formData().catch(() => null)
  if (!formData) {
    return Response.json({ error: "Expected multipart/form-data" }, { status: 400 })
  }

  const parsed = uploadSchema.safeParse({ file: formData.get("file") })
  if (!parsed.success) {
    return Response.json({ error: z.flattenError(parsed.error).fieldErrors }, { status: 400 })
  }

  const { file } = parsed.data

  // The MIME type comes from the client, so also check the file's first bytes
  if ((await file.slice(0, 5).text()) !== "%PDF-") {
    return Response.json({ error: "Not a valid PDF" }, { status: 400 })
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const result = await ingestPdf(bytes, file.name.replace(/\.pdf$/i, ""))

    if (!result) {
      return Response.json(
        { error: "No text found. Scanned PDFs aren't supported yet." },
        { status: 422 }
      )
    }
    return Response.json(result, { status: 201 })
  } catch (error) {
    console.error("Ingestion failed:", error)
    return Response.json(
      { error: "Ingestion failed. Check the server terminal." },
      { status: 500 }
    )
  }
}