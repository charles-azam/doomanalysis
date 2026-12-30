/** What parts.ts writes: the life score of every country today and the shares it is the mean of, in the order of `partsOfScore`. */
export type PartsFile = {
  futures: number; ended: number
  /** Futures by the grade of the world's average life in 2100: by the score in use, and with law and liberties counted as one part instead of two. */
  used: number[]; once: number[]
  /** `war` is what fighting takes off the whole. A part that nobody has measured is null. */
  places: Record<string, { score: number; once: number; war: number; parts: (number | null)[] }>
}
