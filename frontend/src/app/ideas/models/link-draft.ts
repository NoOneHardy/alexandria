import type {LinkType} from '@alexandria/common/link-type-schema'

export interface LinkDraft {
  type: LinkType
  linkedIdeaId: string | null
}
