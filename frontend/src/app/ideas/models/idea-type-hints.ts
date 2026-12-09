import type {IdeaType} from '@alexandria/common/idea-type-schema'

export const IDEA_TYPE_HINTS: Record<IdeaType, string> = {
  software: 'Apps, tools, services',
  'physical-product': 'Things you can hold',
  business: 'Ventures and offers',
  'creative-work': 'Writing, art, media',
  other: 'Stays outside the Lifecycle'
}
