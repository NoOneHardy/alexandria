import {inject, Injectable, signal} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {isSameTitle} from '@alexandria/common/is-same-title'
import type {TitleHolder} from '../models/title-holder'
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
  // Until they are loaded, only the server notices a taken Title.
  private readonly others = inject(OtherIdeasService)
  // The Title as it was when the person last paused or left the field.
  private readonly settledTitle = signal('')
  // What the server refused, which the Ideas known here may not explain.
  private readonly refusal = signal<{title: string; holderId: string} | null>(
    null
  )

  /** From now on this Title is judged, until it changes. */
  settle(title: string): void {
    this.settledTitle.set(title)
  }

  rememberRefusal(title: string, holderId: string): void {
    this.refusal.set({title, holderId})
  }

  isKnownToBeTaken(title: string): boolean {
    return this.findKnownHolder(title) !== null
  }

  findHolder(title: string): TitleHolder | null {
    const holder = this.findKnownHolder(title)
    if (holder !== null) {
      const shown = followMerges(holder, this.others.ideas())
      return {
        ideaId: shown.id,
        mergedIntoTitle: shown === holder ? null : shown.title
      }
    }
    const refusal = this.refusal()
    return refusal !== null && isSameTitle(refusal.title, title)
      ? {ideaId: refusal.holderId, mergedIntoTitle: null}
      : null
  }

  private findKnownHolder(title: string): Idea | null {
    if (title !== this.settledTitle()) return null
    return (
      this.others
        .ideas()
        .find(
          (idea) =>
            isSameTitle(idea.title, title) && !this.captures.isFromLostTry(idea)
        ) ?? null
    )
  }
}
