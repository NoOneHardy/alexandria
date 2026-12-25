import {HttpErrorResponse} from '@angular/common/http'
import {inject, Injectable} from '@angular/core'
import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {IdeasService} from '../../shared/services/ideas.service'
import type {CaptureOutcome} from '../models/capture-outcome'

/**
 * Captures the Idea of one form, and never twice: when an answer was lost, it
 * finds out whether the Idea was saved before it sends anything again. Each
 * form provides its own.
 */
@Injectable()
export class IdeaCaptureService {
  private readonly ideas = inject(IdeasService)
  // The last try whose answer was lost, so that nobody knows yet whether the
  // server saved it.
  private lostTry: CaptureIdea | null = null

  /** Throws when the Idea wasn't captured, or when that can't be found out. */
  async capture(input: CaptureIdea): Promise<CaptureOutcome> {
    const earlier = await this.findIdeaOfLostTry()
    if (earlier !== null) return this.settleLostTry(earlier, input)
    try {
      const outcome = await this.ideas.capture(input)
      // The lost try may have reached the server after it was looked for.
      const late =
        outcome.status === 'title-taken' ? await this.findIdeaOfLostTry() : null
      return late === null ? outcome : this.settleLostTry(late, input)
    } catch (error) {
      if (wasRefused(error)) throw error
      this.lostTry = input
      const saved = await this.findIdeaOfLostTry()
      if (saved === null) throw error
      return this.settleLostTry(saved, input)
    }
  }

  readLostTry(): CaptureIdea | null {
    return this.lostTry
  }

  /** Takes over the lost try of a form that the end of the session closed. */
  resumeAfter(lostTry: CaptureIdea | null): void {
    this.lostTry = lostTry
  }

  private async findIdeaOfLostTry(): Promise<Idea | null> {
    const lostTry = this.lostTry
    if (lostTry === null) return null
    const ideas = await this.ideas.list()
    return ideas.find((idea) => isIdeaOf(lostTry, idea)) ?? null
  }

  private settleLostTry(idea: Idea, input: CaptureIdea): CaptureOutcome {
    const unchanged = JSON.stringify(this.lostTry) === JSON.stringify(input)
    this.lostTry = null
    this.ideas.acknowledgeCapture(idea.id)
    if (unchanged) return {status: 'captured', idea}
    return {status: 'captured-before-change', idea}
  }
}

function isIdeaOf(
  {title, coreStatement, ideaType}: CaptureIdea,
  idea: Idea
): boolean {
  return (
    idea.title === title &&
    idea.coreStatement === coreStatement &&
    idea.ideaType === ideaType &&
    idea.contributions.some(
      ({kind, agentClientId}) =>
        kind === contributionKindSchema.enum.captured && agentClientId === null
    )
  )
}

function wasRefused(error: unknown): boolean {
  return (
    error instanceof HttpErrorResponse &&
    error.status >= 400 &&
    error.status < 500
  )
}
