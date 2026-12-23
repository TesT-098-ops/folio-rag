import * as ai from "@workspace/ai"
import * as db from "@workspace/db"

export function GET() {
  return Response.json({
    ai: Object.keys(ai),
    db: Object.keys(db),
    hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
  })
}