import { existsSync } from "node:fs"
import type { NextConfig } from "next"

// Load the .env file from the project root
if (existsSync("../../.env")) process.loadEnvFile("../../.env")

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui", "@workspace/db", "@workspace/ai"],
}

export default nextConfig