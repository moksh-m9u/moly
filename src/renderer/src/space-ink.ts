export function spaceInk(color: number): string {
  return `color-mix(in srgb, var(--space-${color}) var(--space-glyph-${color}), var(--fg))`
}
