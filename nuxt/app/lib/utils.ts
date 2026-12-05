import type { ClassValue } from 'clsx'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/** Visible keyboard focus. No `outline-none` beside it: in Tailwind 4 it sets the outline style to `none` for the
 * focused state too, and no ring is drawn. */
export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

/** At least 44px under a finger; a mouse keeps the compact size. */
export const touchTarget = 'pointer-coarse:min-h-11 pointer-coarse:min-w-11'
