import {inject, Injectable, signal} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {isSameTitle} from '@alexandria/common/is-same-title'
import {IdeasService} from '../../shared/services/ideas.service'
import type {TitleHolder} from '../models/title-holder'

/**
 * Knows whether another Idea already has the Title of one form, and which.
 * Each form provides its own.
 */
@Injectable()
export class TakenTitleService {
  private readonly ideas = inject(IdeasService)
  private readonly otherIdeas = signal<Idea[]>([])
  // The Title as it was when the person last paused or left the field.
  private readonly settledTitle = signal('')
  // What the server refused, which the Ideas known here may not explain.
  private readonly refusal = signal<{title: string; holderId: string} | null>(
    null
  )

  /** Without the other Ideas, only the server notices a taken Title. */
  loadIdeas(): void {
    this.ideas.list().then(
      (ideas) => {
        this.otherIdeas.set(ideas)
      },
      () => undefined
    )
  }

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
    if (holder !== null) return this.followMerges(holder)
    const refusal = this.refusal()
    return refusal !== null && isSameTitle(refusal.title, title)
      ? {ideaId: refusal.holderId, mergedIntoTitle: null}
      : null
  }

  private findKnownHolder(title: string): Idea | null {
    if (title !== this.settledTitle()) return null
    return (
      this.otherIdeas().find((idea) => isSameTitle(idea.title, title)) ?? null
    )
  }

  private followMerges(holder: Idea): TitleHolder {
    let shown = holder
    const followed = new Set([holder.id])
    for (;;) {
      const {mergedIntoTitle} = shown
      const next = this.otherIdeas().find(
        ({id, title}) => title === mergedIntoTitle && !followed.has(id)
      )
      if (next === undefined) break
      followed.add(next.id)
      shown = next
    }
    return {
      ideaId: shown.id,
      mergedIntoTitle: shown === holder ? null : shown.title
    }
  }
}
