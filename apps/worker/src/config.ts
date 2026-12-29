export const JOB = { pollMs: 1000, timeoutMs: 5 * 60_000 } as const

export const COLLECT = { minPosts: 10, pageSize: 100, pauseMs: 1000 } as const

export const MEDIA = { postWidth: 600, avatarSize: 320, emojiSize: 256, pauseMs: 500, reserveMs: 45_000 } as const

export const AI = { limitMs: 150_000, requestTimeoutMs: 90_000, maxTokens: 12_000 } as const

export const SAMPLE = {
  maxPosts: 300,
  maxChars: 400,
  minChars: 12,
  minPosts: 10,
  minTotal: 500,
  minRepeats: 4,
  repeatShare: 0.01,
} as const
