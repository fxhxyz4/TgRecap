import { IMAGE_CACHE_BYTES } from "@/config/cards"

export const createImageCache = (limitBytes: number) => {
  const images = new Map<string, { image: Promise<Buffer>; bytes: number }>()
  let total = 0

  const drop = (key: string) => {
    total -= images.get(key)?.bytes ?? 0
    images.delete(key)
  }

  const add = (key: string, render: () => Promise<Buffer>) => {
    const entry = { image: render(), bytes: 0 }
    images.set(key, entry)

    entry.image.then(
      ({ length }) => {
        if (images.get(key) !== entry) return

        entry.bytes = length
        total += length

        for (const oldest of images.keys()) {
          if (total <= limitBytes) break
          drop(oldest)
        }
      },
      () => {
        if (images.get(key) === entry) drop(key)
      }
    )

    return entry.image
  }

  return {
    has: (key: string): boolean => images.has(key),
    get: (key: string, render: () => Promise<Buffer>): Promise<Buffer> => {
      const known = images.get(key)
      if (!known) return add(key, render)

      images.delete(key)
      images.set(key, known)

      return known.image
    },
  }
}

export const imageCache = createImageCache(IMAGE_CACHE_BYTES)
