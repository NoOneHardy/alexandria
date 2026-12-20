import type {LinkReading} from './link-reading-schema.ts'

export const LINK_READING_LABELS: Record<LinkReading, string> = {
  'builds-on': 'Builds On',
  'built-on-by': 'Built On By',
  'alternative-to': 'Alternative To',
  'conflicts-with': 'Conflicts With'
}
