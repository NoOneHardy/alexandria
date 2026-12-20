import type {LinkRelationship} from './link-relationship-schema.ts'

export const LINK_RELATIONSHIP_LABELS: Record<LinkRelationship, string> = {
  'builds-on': 'Builds On',
  'built-on-by': 'Built On By',
  'alternative-to': 'Alternative To',
  'conflicts-with': 'Conflicts With',
  'merged-into': 'Merged Into',
  'merged-from': 'Merged From'
}
