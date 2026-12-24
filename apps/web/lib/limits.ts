// Vercel rejects request bodies over 4.5 MB, so stay safely below that
export const MAX_UPLOAD_MB = 4
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
