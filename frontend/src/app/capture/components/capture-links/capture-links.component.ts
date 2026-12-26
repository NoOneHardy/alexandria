import {Component, computed, inject, signal, viewChild} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {LINK_RELATIONSHIP_LABELS} from '@alexandria/common/link-relationship-labels'
import type {LinkType} from '@alexandria/common/link-type-schema'
import {IdeaSearchComponent} from '../../../shared/components/idea-search/idea-search.component'
import {CaptureDraftService} from '../../services/capture-draft.service'
import {OtherIdeasService} from '../../../shared/services/other-ideas.service'
import {RelatedIdeasService} from '../../services/related-ideas.service'
import {LinkPickerComponent} from '../link-picker/link-picker.component'
import {LinkTypeChoiceComponent} from '../link-type-choice/link-type-choice.component'
import {LinkedRowComponent} from '../linked-row/linked-row.component'

/** The Links a new Idea will have, and the search for another Idea to link. */
@Component({
  selector: 'alx-capture-links',
  imports: [
    IdeaSearchComponent,
    LinkPickerComponent,
    LinkTypeChoiceComponent,
    LinkedRowComponent
  ],
  templateUrl: './capture-links.component.html',
  styleUrl: './capture-links.component.scss'
})
export class CaptureLinksComponent {
  private readonly drafts = inject(CaptureDraftService)
  private readonly others = inject(OtherIdeasService)
  private readonly related = inject(RelatedIdeasService)
  private readonly picker = viewChild(LinkPickerComponent)
  protected readonly labels = LINK_RELATIONSHIP_LABELS
  protected readonly links = this.drafts.links
  protected readonly ideas = this.others.ideas
  protected readonly state = this.others.state
  /** The Idea whose kind of Link is being chosen. */
  protected readonly chosenIdea = signal<Idea | null>(null)
  protected readonly likely = computed(() =>
    this.related.relatedIdeas().map(({idea, capturedJustNow}) => ({
      ideaId: idea.id,
      reason: capturedJustNow ? 'Captured just now' : 'Similar'
    }))
  )
  protected readonly refusals = computed(
    () =>
      new Map([
        ...this.ideas().flatMap(({id, mergedIntoTitle}) =>
          mergedIntoTitle === null
            ? []
            : [[id, `Merged into “${mergedIntoTitle}”`] as const]
        ),
        ...this.links().map(
          ({linkedIdea}) => [linkedIdea.id, 'Already linked'] as const
        )
      ])
  )

  protected choose(idea: Idea): void {
    this.chosenIdea.update((chosen) => (chosen?.id === idea.id ? null : idea))
  }

  protected link(type: LinkType): void {
    const idea = this.chosenIdea()
    if (idea === null) return
    this.drafts.toggleLink(idea, type)
    this.picker()?.close()
  }

  protected remove(ideaId: string): void {
    this.drafts.removeLink(ideaId)
    this.picker()?.focusOpener()
  }
}
