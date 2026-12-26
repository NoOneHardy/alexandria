import type {LinkType} from '@alexandria/common/link-type-schema'

export interface LinkDraft {
  type: LinkType
  /** Empty until an Idea is chosen. */
  linkedIdeaId: string
}
