/** Matches strings containing at least one Unicode letter (Latin, Tamil, etc.). */
export const HAS_LETTER_PATTERN = /\p{L}/u

/** Returns true when the value contains at least one Unicode letter. */
export function hasLetter(value: string): boolean {
  return HAS_LETTER_PATTERN.test(value)
}
