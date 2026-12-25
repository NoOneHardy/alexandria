import {inject, Injectable} from '@angular/core'
import type {ChosenLink} from '@alexandria/common/chosen-link-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {IdeasService} from '../../shared/services/ideas.service'

/** Saves the Links of an Idea that was just captured. */
@Injectable({providedIn: 'root'})
export class IdeaLinkingService {
  private readonly ideas = inject(IdeasService)

  /** Resolves to the Links that could not be saved, for another try. */
  async addLinks(
    captured: Idea,
    links: readonly ChosenLink[]
  ): Promise<ChosenLink[]> {
    let idea = captured
    const missing: ChosenLink[] = []
    for (const link of links) {
      const linked = await this.addLink(idea, link)
      if (linked === null) missing.push(link)
      else idea = linked
    }
    if (missing.length < links.length) {
      this.ideas.acknowledgeLinks(
        links
          .filter((link) => !missing.includes(link))
          .map(({linkedIdea}) => linkedIdea.id)
      )
    }
    return missing
  }

  private async addLink(idea: Idea, link: ChosenLink): Promise<Idea | null> {
    const linked = await this.sendLink(idea, link)
    if (linked !== null) return linked
    // The Link may be saved without its answer having arrived, or the Idea may
    // have changed since it was read.
    const current = await this.ideas.get(idea.id).catch(() => null)
    if (current === null) return null
    if (hasLink(current, link)) return current
    return current.version === idea.version
      ? null
      : this.sendLink(current, link)
  }

  private async sendLink(
    idea: Idea,
    {type, linkedIdea}: ChosenLink
  ): Promise<Idea | null> {
    try {
      const outcome = await this.ideas.addLink(idea, {
        type,
        linkedIdeaId: linkedIdea.id
      })
      return outcome.status === 'saved' ? outcome.value : null
    } catch {
      return null
    }
  }
}

function hasLink({links}: Idea, {type, linkedIdea}: ChosenLink): boolean {
  return links.some(
    (link) => link.relationship === type && link.linkedIdea.id === linkedIdea.id
  )
}
