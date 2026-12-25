import {computed, Injectable, signal} from '@angular/core'
import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {LinkType} from '@alexandria/common/link-type-schema'

const EMPTY_DRAFT: CaptureIdeaDraft = {
  title: '',
  coreStatement: '',
  ideaType: null,
  scale: null,
  problems: [],
  links: [],
  questions: [],
  assumptions: []
}

/**
 * What one capture form holds, for the form and for what opens over it. Each
 * form provides its own.
 */
@Injectable()
export class CaptureDraftService {
  readonly draft = signal(EMPTY_DRAFT)
  readonly links = computed(() => this.draft().links)

  findLinkType(ideaId: string): LinkType | null {
    return (
      this.links().find(({linkedIdea}) => linkedIdea.id === ideaId)?.type ??
      null
    )
  }

  /**
   * An Idea has one kind of Link to the new one at most: another kind takes
   * its place, and the same kind again removes it.
   */
  toggleLink({id, title}: Pick<Idea, 'id' | 'title'>, type: LinkType): void {
    const removes = this.findLinkType(id) === type
    this.removeLink(id)
    if (removes) return
    this.draft.update((draft) => ({
      ...draft,
      links: [...draft.links, {type, linkedIdea: {id, title}}]
    }))
  }

  removeLink(ideaId: string): void {
    this.draft.update((draft) => ({
      ...draft,
      links: draft.links.filter(({linkedIdea}) => linkedIdea.id !== ideaId)
    }))
  }
}
