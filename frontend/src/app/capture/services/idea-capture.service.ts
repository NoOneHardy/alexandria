import {inject, Injectable} from '@angular/core'
import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {IdeasService} from '../../shared/services/ideas.service'
import {OnceOnlySaveService} from '../../shared/services/once-only-save.service'
import type {CaptureOutcome} from '../models/capture-outcome'

/** Captures the Idea of one form, and never twice. Each form provides its own. */
@Injectable()
export class IdeaCaptureService {
  private readonly ideas = inject(IdeasService)
  private readonly onceOnly = inject(OnceOnlySaveService).create<
    CaptureIdea,
    Idea
  >({
    send: async (input) => {
      const outcome = await this.ideas.capture(input)
      return outcome.status === 'title-taken'
        ? outcome
        : {status: 'saved', saved: outcome.idea}
    },
    findSaved: async (input) => {
      const ideas = await this.ideas.list()
      return ideas.find((idea) => isIdeaOf(input, idea)) ?? null
    },
    acknowledge: ({id}) => {
      this.ideas.acknowledgeCapture(id)
    }
  })

  readonly readLostTry = this.onceOnly.readLostTry
  readonly resumeAfter = this.onceOnly.resumeAfter

  /** Whether a lost try of this form saved the Idea, so that no one else did. */
  isFromLostTry(idea: Idea): boolean {
    const lostTry = this.readLostTry()
    return lostTry !== null && isIdeaOf(lostTry, idea)
  }

  /** Throws when the Idea wasn't captured, or when that can't be found out. */
  async capture(input: CaptureIdea): Promise<CaptureOutcome> {
    const outcome = await this.onceOnly.save(input)
    if (outcome.status === 'title-taken') return outcome
    const {saved: idea} = outcome
    if (outcome.status === 'saved') return {status: 'captured', idea}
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
