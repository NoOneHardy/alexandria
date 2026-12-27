import {inject, Injectable} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMovableStage} from '@alexandria/common/is-movable-stage'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import type {Question} from '@alexandria/common/question-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {MessageService} from '../../shared/services/message.service'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {DraftService} from '../../shared/services/draft.service'
import {SessionService} from '../../shared/services/session.service'
import {GraduationLinkDraftsService} from './graduation-link-drafts.service'
import {IdeaFormsService} from './idea-forms.service'
import type {QuestionAnswer} from '../models/question-answer'
import {IdeasService} from '../../shared/services/ideas.service'
import {IdeaWritesService} from './idea-writes.service'

const stages = lifecycleStageSchema.options

/** The changes to the Idea shown that its page and the start page both offer. */
@Injectable()
export class IdeaActionsService {
  private readonly ideas = inject(IdeasService)
  private readonly messages = inject(MessageService)
  private readonly forms = inject(IdeaFormsService)
  private readonly writes = inject(IdeaWritesService)
  private readonly graduationLinks = inject(GraduationLinkDraftsService)
  private readonly drafts = inject(DraftService)
  private readonly session = inject(SessionService)

  readonly rewriteCoreStatement = async (
    coreStatement: string
  ): Promise<boolean> => {
    const idea = this.writes.idea()
    if (idea === null) return false
    if (coreStatement === idea.coreStatement) return true
    if (!(await this.saveCoreStatement(coreStatement))) return false
    this.writes.showWithUndo(idea, 'Core Statement rewritten', () =>
      this.saveCoreStatement(idea.coreStatement)
    )
    return true
  }

  async saveCoreStatement(coreStatement: string): Promise<boolean> {
    const rewritten = await this.writes.save((idea) =>
      this.ideas.rewriteCoreStatement(idea, coreStatement)
    )
    // The rewrite turned the open Proposals stale.
    if (rewritten) await this.writes.view.refreshAfterSave()
    return rewritten
  }

  readonly linkProblem = (problemId: string): Promise<boolean> =>
    this.writes.saveAndOfferUndo(
      (idea) => this.ideas.linkProblem(idea, problemId),
      'Problem linked',
      () =>
        this.writes.save((idea) => this.ideas.unlinkProblem(idea, problemId))
    )

  readonly saveFirstStep = (firstStep: string): Promise<boolean> => {
    const previous = this.writes.idea()?.firstStep ?? null
    if (firstStep === previous) return Promise.resolve(true)
    return this.writes.saveAndOfferUndo(
      (idea) => this.ideas.setFirstStep(idea, firstStep),
      'First Step saved',
      () => this.restoreFirstStep(previous)
    )
  }

  restoreFirstStep(firstStep: string | null): Promise<boolean> {
    return this.writes.save((idea) =>
      firstStep === null
        ? this.ideas.clearFirstStep(idea)
        : this.ideas.setFirstStep(idea, firstStep)
    )
  }

  readonly moveTo = async (
    idea: Idea,
    stage: LifecycleStage
  ): Promise<void> => {
    const previousStage = idea.stage
    const movesOn =
      isMovableStage(previousStage) &&
      stages.indexOf(stage) > stages.indexOf(previousStage)
    const nextStageKey = this.forms.buildNextStageKey()
    if (movesOn && this.forms.isWaitingAtButton(nextStageKey)) return
    const moved = await this.writes.send(
      () => this.moveTo(idea, stage),
      () => this.writes.changeStage(() => this.ideas.moveStage(idea, stage)),
      movesOn ? nextStageKey : null
    )
    if (!moved) return
    this.writes.showWithUndo(idea, `Moved to ${STAGE_LABELS[stage]}`, () =>
      isMovableStage(previousStage)
        ? this.moveStageByStage(stage, previousStage)
        : Promise.resolve(false)
    )
  }

  // The backend moves forward one stage at a time and back in one step.
  private async moveStageByStage(
    from: LifecycleStage,
    to: LifecycleStage
  ): Promise<boolean> {
    const start = stages.indexOf(from)
    const end = stages.indexOf(to)
    const path = end < start ? [to] : stages.slice(start + 1, end + 1)
    let reached = from
    for (const stage of path) {
      const move = () =>
        this.writes.changeStage((idea) => this.ideas.moveStage(idea, stage))
      const stoppedAt = reached
      // The first step is sent again with the whole Undo, a later one goes on
      // from the stage it stopped at.
      const moved = await (stoppedAt === from
        ? move()
        : this.writes.send(() => this.moveStageByStage(stoppedAt, to), move))
      if (!moved) return false
      reached = stage
    }
    return true
  }

  readonly shelve = async (idea: Idea): Promise<void> => {
    const shelved = await this.writes.send(
      () => this.shelve(idea),
      () => this.writes.changeStage(() => this.ideas.shelve(idea))
    )
    if (!shelved) return
    this.writes.showWithUndo(idea, 'Shelved', () =>
      this.writes.changeStage((shelved) => this.ideas.revive(shelved))
    )
  }

  /** Resolves to whether the Idea Graduated. If not, its link stays. */
  readonly graduate = async (link: string): Promise<boolean> => {
    const ideaId = this.writes.ideaId()
    const formKey = this.forms.buildGraduationKey()
    const graduated = await this.forms.sendFrom(formKey, () =>
      this.writes.changeStage((idea) => this.ideas.graduate(idea, link))
    )
    if (!graduated) {
      // The login page is on its way: the person comes back to this Idea.
      if (this.session.account() === null) {
        this.drafts.keepInterruptedForm(formKey)
      }
      return false
    }
    this.graduationLinks.discard(ideaId)
    // The Undo of an earlier change can no longer be done.
    this.messages.dismiss()
    // Its open Merge Proposals turned stale.
    void this.writes.view.refreshAfterSave()
    return true
  }

  readonly chooseScale = async (idea: Idea, scale: Scale): Promise<void> => {
    const previous = idea.scale
    const scaled = await this.writes.send(
      () => this.chooseScale(idea, scale),
      () => this.writes.save(() => this.ideas.setScale(idea, scale))
    )
    if (!scaled) return
    const text = `Scale is now ${SCALE_LABELS[scale]}`
    // The backend can't clear a Scale, so the first choice has no way back.
    if (previous === null) {
      this.messages.show({text})
      return
    }
    this.writes.showWithUndo(idea, text, () =>
      this.writes.save((scaled) => this.ideas.setScale(scaled, previous))
    )
  }

  readonly answerQuestion = ({
    id,
    answer
  }: QuestionAnswer): Promise<boolean> => {
    const previous = this.findQuestion(id)?.answer ?? null
    if (answer === previous) return Promise.resolve(true)
    return this.writes.saveAndOfferUndo(
      (idea) => this.ideas.answerQuestion(idea, id, answer),
      'Answer saved',
      () => this.restoreAnswer(id, previous)
    )
  }

  restoreAnswer(questionId: string, answer: string | null): Promise<boolean> {
    return this.writes.save((idea) =>
      answer === null
        ? this.ideas.reopenQuestion(idea, questionId)
        : this.ideas.answerQuestion(idea, questionId, answer)
    )
  }

  findQuestion(questionId: string): Question | undefined {
    return this.writes.idea()?.questions.find(({id}) => id === questionId)
  }

  // The backend keeps every Note, so adding one offers no Undo.
  readonly addNote = (text: string): Promise<boolean> =>
    this.writes.saveAndOfferUndo(
      (idea) => this.ideas.addNote(idea, text),
      'Note added'
    )
}
