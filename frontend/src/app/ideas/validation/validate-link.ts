import {required, type SchemaPathTree, validate} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Link} from '@alexandria/common/link-schema'
import type {LinkDraft} from '../models/link-draft'

export function validateLink(
  draft: SchemaPathTree<LinkDraft>,
  {
    readLinks,
    readLinkableIdeas
  }: {
    readLinks: () => Link[]
    readLinkableIdeas: () => Pick<Idea, 'id'>[] | null
  }
): void {
  required(draft.linkedIdeaId, {message: 'Choose an Idea to link.'})
  validate(draft.linkedIdeaId, ({value, valueOf}) => {
    const linkedIdeaId = value()
    if (linkedIdeaId === null) return undefined
    if (!readLinkableIdeas()?.some(({id}) => id === linkedIdeaId)) {
      return {
        kind: 'gone',
        message: 'This Idea can no longer be linked. Choose another.'
      }
    }
    return readLinks().some(
      ({relationship, linkedIdea}) =>
        linkedIdea.id === linkedIdeaId && relationship === valueOf(draft.type)
    )
      ? {kind: 'linked', message: 'This Idea already has this Link.'}
      : undefined
  })
}
