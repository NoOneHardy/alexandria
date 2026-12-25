import type {Variant} from './variant.ts'
import {VARIANTS} from './variants.ts'

/** Names variants the short way: "everywhere", "desktop", "phone dark". */
export function describeVariants(variants: readonly Variant[]): string {
  if (variants.length === VARIANTS.length) return 'everywhere'
  for (const word of ['desktop', 'phone', 'light', 'dark']) {
    const named = VARIANTS.filter(
      ({size, mode}) => size === word || mode === word
    )
    if (named.every((variant) => variants.includes(variant))) {
      const others = variants.filter((variant) => !named.includes(variant))
      return [
        word,
        ...(others.length > 0 ? [describeVariants(others)] : [])
      ].join(', ')
    }
  }
  return variants.map(({size, mode}) => `${size} ${mode}`).join(', ')
}
