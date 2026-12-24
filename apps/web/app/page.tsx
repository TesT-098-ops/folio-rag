import Link from "next/link"
import { connection } from "next/server"

import { Galaxy } from "@/components/galaxy"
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

const count = (n: number | null, word: string) => `${n ?? 0} ${word}${n === 1 ? "" : "s"}`

export default async function Page() {
  // Read the database on each request, not once at build time
  await connection()
  const library = await listBooks(getDb())

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-6 py-10">
      <section className="grid items-center gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Ask your books. Check every answer.
          </h1>
          <p className="text-muted-foreground max-w-md">
            Upload a PDF to get chapter summaries and answers that cite the page they came from.
          </p>
          <UploadForm />
        </div>
        <Galaxy className="h-72 w-full overflow-hidden sm:h-96" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-medium">Your library</h2>
        {library.length === 0 ? (
          <p className="text-muted-foreground text-sm">Upload your first PDF to start reading.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {library.map((book) => (
              <li key={book.id}>
                <Link href={`/books/${book.id}`} className="block h-full">
                  <Card className="hover:border-foreground/40 h-full border transition-colors">
                    <CardHeader>
                      <CardTitle className="break-words">{book.title}</CardTitle>
                      <CardDescription className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{book.format.toUpperCase()}</Badge>
                        {count(book.totalPages, "page")}, {count(book.totalChapters, "chapter")}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
