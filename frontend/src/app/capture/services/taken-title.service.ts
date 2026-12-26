import {inject, Injectable} from '@angular/core'
import type {TitleHolder} from '../models/title-holder'
import {createTakenTitles} from '../../shared/services/create-taken-titles'
import {followMerges} from '../../shared/services/follow-merges'
import {OtherIdeasService} from '../../shared/services/other-ideas.service'
import {IdeaCaptureService} from './idea-capture.service'

/**
 * Knows whether another Idea already has the Title of one form, and which.
 * Each form provides its own.
 */
@Injectable()
export class TakenTitleService {
  private readonly captures = inject(IdeaCaptureService)
  private readonly others = inject(OtherIdeasService)
  private readonly takenTitles = createTakenTitles(() =>
    this.others.ideas().filter((idea) => !this.captures.isFromLostTry(idea))
  )
  readonly settle = this.takenTitles.settle
  readonly rememberRefusal = this.takenTitles.rememberRefusal

  isKnownToBeTaken(title: string): boolean {
    return this.takenTitles.findHolder(title) !== null
  }

  findHolder(title: string): TitleHolder | null {
    const holder = this.takenTitles.findHolder(title)
    if (holder !== null) {
      const shown = followMerges(holder, this.others.ideas())
      return {
        ideaId: shown.id,
        mergedIntoTitle: shown === holder ? null : shown.title
      }
    }
    const ideaId = this.takenTitles.findHolderId(title)
    return ideaId === null ? null : {ideaId, mergedIntoTitle: null}
  }
}
