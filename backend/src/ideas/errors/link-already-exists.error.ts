import type {LinkType} from '@alexandria/common/link-type-schema'

export class LinkAlreadyExistsError extends Error {
  override name = 'LinkAlreadyExistsError'
  statusCode = 409

  constructor(type: LinkType, ideaId: string, linkedIdeaId: string) {
    super(
      `The Ideas ${ideaId} and ${linkedIdeaId} already have this ${type} Link`
    )
  }
}
