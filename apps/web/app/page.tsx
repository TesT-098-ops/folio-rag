import Link from "next/link"
import { connection } from "next/server"

import { UploadForm } from "@/components/upload-form"
import { getDb } from "@/lib/db"
import { listBooks } from "@workspace/db"
import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export default async function Page() {
  // Read the database on each request, not once at build time
  await connection()
  const library = await listBooks(getDb())

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">folio-rag library</h1>
      <UploadForm />

      {library.length === 0 ? (
        <p className="text-muted-foreground text-sm">No books yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {library.map((book) => (
            <li key={book.id}>
              <Link href={`/books/${book.id}`} className="block">
                <Card className="hover:bg-muted/50">
                  <CardHeader>
                    <CardTitle className="break-words">{book.title}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <Badge variant="secondary">{book.format.toUpperCase()}</Badge>
                      {book.totalPages} pages · {book.totalChapters} chapters
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}