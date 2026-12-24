import { createHash, timingSafeEqual } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"

const digest = (value: string) => createHash("sha256").update(value).digest()

/** Reads the password from a Basic auth header. Any username is accepted. */
function passwordFrom(header: string | null) {
  if (!header?.startsWith("Basic ")) return null
  const decoded = Buffer.from(header.slice(6), "base64").toString()
  const colon = decoded.indexOf(":")
  return colon < 0 ? null : decoded.slice(colon + 1)
}

/** One shared password for every page and API route. */
export function proxy(request: NextRequest) {
  const expected = process.env.APP_PASSWORD
  if (!expected) {
    // Open on your own computer, locked if a deployment forgets the password
    if (process.env.NODE_ENV !== "production") return NextResponse.next()
    return new NextResponse("APP_PASSWORD is not set", { status: 503 })
  }

  // Browsers resend the password by themselves, so refuse posts from other sites
  if (request.method !== "GET" && request.headers.get("sec-fetch-site") === "cross-site") {
    return new NextResponse("Forbidden", { status: 403 })
  }

  const given = passwordFrom(request.headers.get("authorization"))
  if (given !== null && timingSafeEqual(digest(given), digest(expected))) {
    return NextResponse.next()
  }

  return new NextResponse("Password required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="folio-rag", charset="UTF-8"' },
  })
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
