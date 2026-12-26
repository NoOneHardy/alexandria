import {computed, inject, Injectable, linkedSignal, signal} from '@angular/core'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import {SheetService} from '../../shared/services/sheet.service'
import type {RelatedIdea} from '../models/related-idea'
import type {RelatedMatch} from '../../shared/models/related-match'
import {CaptureDraftService} from './capture-draft.service'
import {createRelatedIdeasFinder} from '../../shared/services/create-related-ideas-finder'
import {OtherIdeasService} from '../../shared/services/other-ideas.service'
import {IdeaCaptureService} from './idea-capture.service'

/**
 * The Ideas listed in one capture form while someone writes: those that
 * resemble the new one, then those captured in a row before it. Each form
 * provides its own.
 */
@Injectable()
export class RelatedIdeasService {
  private readonly captures = inject(IdeaCaptureService)
  private readonly drafts = inject(CaptureDraftService)
  private readonly others = inject(OtherIdeasService)
  private readonly sheets = inject(SheetService)
  /** The Ideas the new one can be linked to, without the one a lost try saved. */
  readonly linkableIdeas = computed(() =>
    this.others.ideas().filter((idea) => !this.captures.isFromLostTry(idea))
  )
  private readonly findRelated = computed(() =>
    createRelatedIdeasFinder(this.linkableIdeas())
  )
  /** The IDs of the Ideas captured in a row before, the last one first. */
  readonly capturedBefore = signal<readonly string[]>([])
  private readonly matches = linkedSignal<RelatedMatch[], RelatedMatch[]>({
    source: () => this.findRelated()(this.drafts.draft()),
    computation: (matches, previous) => keepPlaces(matches, previous?.value)
  })
  readonly relatedIdeas = computed((): RelatedIdea[] => {
    const capturedBefore = this.capturedBefore()
    const matches = this.matches().map((match) => ({
      ...match,
      capturedJustNow: capturedBefore.includes(match.idea.id)
    }))
    const others = capturedBefore
      .filter((id) => !matches.some(({idea}) => idea.id === id))
      .map((id) => this.others.ideas().find((idea) => idea.id === id))
      .filter((idea) => idea !== undefined)
      .filter((idea) => !isMergedOriginal(idea))
      .map((idea) => ({
        idea,
        mergedOriginalTitle: null,
        capturedJustNow: true
      }))
    return [...matches, ...others]
  })

  /** Opens an Idea over the form, also one that isn't listed. */
  open(ideaId: string): void {
    void this.sheets.openInside('capture', ['ideas', ideaId])
  }
}

// Rows that stay don't move, or a press could hit the wrong one. A new match
// takes the place of one that left.
function keepPlaces(
  matches: RelatedMatch[],
  shown: RelatedMatch[] = []
): RelatedMatch[] {
  const findMatch = (id: string) => matches.find(({idea}) => idea.id === id)
  const newMatches = matches.filter(
    ({idea}) => !shown.some((row) => row.idea.id === idea.id)
  )
  const kept = shown.map(({idea}) => findMatch(idea.id) ?? newMatches.shift())
  return [...kept, ...newMatches].filter((match) => match !== undefined)
}
