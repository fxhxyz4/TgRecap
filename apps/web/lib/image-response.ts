const FOREVER = "public, max-age=31536000, immutable"
const HOUR = "public, max-age=3600"

export const imageResponse = (request: Request, image: Buffer | null, format: "png" | "webp" | "jpeg"): Response => {
  if (!image) return new Response(null, { status: 404 })
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": `image/${format}`,
      "Cache-Control": new URL(request.url).searchParams.has("v") ? FOREVER : HOUR,
    },
  })
}
