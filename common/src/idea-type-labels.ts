import type {IdeaType} from './idea-type-schema.ts'

export const IDEA_TYPE_LABELS: Record<IdeaType, string> = {
  software: 'Software',
  'physical-product': 'Physical Product',
  business: 'Business',
  'creative-work': 'Creative Work',
  other: 'Other'
}
