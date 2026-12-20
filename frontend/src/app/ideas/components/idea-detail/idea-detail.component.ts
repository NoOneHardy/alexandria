import {
  afterNextRender,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {Clipboard} from '@angular/cdk/clipboard'
import {MatButton, MatIconButton} from '@angular/material/button'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel,
  MatSuffix
} from '@angular/material/form-field'
import {MatDialog, MatDialogConfig} from '@angular/material/dialog'
import {MatInput} from '@angular/material/input'
import {MatOption, MatSelect} from '@angular/material/select'
import {Router, RouterLink} from '@angular/router'
import type {AddLink} from '@alexandria/common/add-link-schema'
import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Assumption} from '@alexandria/common/assumption-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {linkRelationshipSchema} from '@alexandria/common/link-relationship-schema'
import {isMovableStage} from '@alexandria/common/is-movable-stage'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {Question} from '@alexandria/common/question-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {type Scale, scaleSchema} from '@alexandria/common/scale-schema'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import {firstValueFrom} from 'rxjs'
import {ConfirmDialogComponent} from '../../../shared/components/confirm-dialog/confirm-dialog.component'
import type {ConfirmDialogData} from '../../../shared/models/confirm-dialog-data'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {ProblemsService} from '../../../shared/services/problems.service'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import {HasRefutedAssumptionPipe} from '../../pipes/has-refuted-assumption.pipe'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import type {QuestionAnswer} from '../../models/question-answer'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import {IdeasService} from '../../services/ideas.service'
import {ProposalsService} from '../../services/proposals.service'
import {requireProblem} from '../../validation/require-problem'
import {requireScale} from '../../validation/require-scale'
import {ideaTitleTakenError} from '../../validation/idea-title-taken-error'
import {validateCoreStatement} from '../../validation/validate-core-statement'
import {validateFirstStep} from '../../validation/validate-first-step'
import {validateGraduationLink} from '../../validation/validate-graduation-link'
import {validateTitle} from '../../validation/validate-title'
import {CoreStatementFieldComponent} from '../core-statement-field/core-statement-field.component'
import {IdeaAssumptionsComponent} from '../idea-assumptions/idea-assumptions.component'
import {IdeaContributionsComponent} from '../idea-contributions/idea-contributions.component'
import {IdeaLinksComponent} from '../idea-links/idea-links.component'
import {IdeaProposalsComponent} from '../idea-proposals/idea-proposals.component'
import {IdeaQuestionsComponent} from '../idea-questions/idea-questions.component'
import {LifecycleProgressComponent} from '../lifecycle-progress/lifecycle-progress.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'

const stages = lifecycleStageSchema.options
const {shelved} = ideaStageSchema.enum
const {graduated} = lifecycleStageSchema.enum
const STAGE_REQUIREMENT_LABELS: Record<StageRequirement, string> = {
  problem: 'A linked Problem',
  scale: 'A Scale',
  'answered-blocking-questions': 'An answer to every Blocking Question',
  'first-step': 'A First Step'
}

type SaveResult = 'saved' | 'title-taken' | 'not-saved'

@Component({
  selector: 'alx-idea-detail',
  imports: [
    CoreStatementFieldComponent,
    FormField,
    FormRoot,
    HasRefutedAssumptionPipe,
    IdeaAssumptionsComponent,
    IdeaContributionsComponent,
    IdeaLinksComponent,
    IdeaProposalsComponent,
    IdeaQuestionsComponent,
    LifecycleProgressComponent,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatIconButton,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    MatSuffix,
    PageFocusDirective,
    RouterLink,
    StageLabelPipe,
    TitleFieldComponent
  ],
  templateUrl: './idea-detail.component.html',
  styleUrl: './idea-detail.component.scss'
})
export class IdeaDetailComponent {
  private readonly ideas = inject(IdeasService)
  private readonly problemsService = inject(ProblemsService)
  private readonly proposalsService = inject(ProposalsService)
  private readonly clipboard = inject(Clipboard)
  private readonly dialog = inject(MatDialog)
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  readonly ideaId = input.required<string>()
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly shelved = shelved
  protected readonly graduated = graduated
  protected readonly scaleLabels = SCALE_LABELS
  protected readonly scales = scaleSchema.options
  protected readonly firstStepLimit = FIRST_STEP_MAX_LENGTH
  protected readonly idea = signal<Idea | null>(null)
  protected readonly proposals = signal<Proposal[]>([])
  protected readonly loadFailed = signal(false)
  protected readonly saveFailed = signal(false)
  protected readonly refreshFailed = signal(false)
  protected readonly changedElsewhere = signal(false)
  protected readonly deleteRefusal = signal<'conflict' | 'failed' | null>(null)
  protected readonly briefCopyOutcome = signal<'copied' | 'failed' | null>(null)
  private readonly otherIdeasLoaded = signal(false)
  private latestLoadNumber = 0
  private readonly allProblems = signal<Problem[]>([])
  private readonly questionsPanel = viewChild(IdeaQuestionsComponent)
  private readonly linksPanel = viewChild(IdeaLinksComponent)
  private readonly firstStepField =
    viewChild<ElementRef<HTMLTextAreaElement>>('firstStepField')
  private readonly currentStage =
    viewChild<ElementRef<HTMLParagraphElement>>('currentStage')
  protected readonly unlinkedProblems = computed(() => {
    const linkedIds = new Set(this.idea()?.problems.map(({id}) => id))
    return this.allProblems().filter(({id}) => !linkedIds.has(id))
  })
  protected readonly linkableIdeas = computed(() =>
    this.otherIdeasLoaded()
      ? this.ideas
          .ideas()
          .filter(
            ({id, mergedIntoTitle}) =>
              id !== this.ideaId() && mergedIntoTitle === null
          )
          .sort((one, other) => one.title.localeCompare(other.title))
      : null
  )
  protected readonly mergedOriginalIds = computed(
    () =>
      new Set(
        this.ideas
          .ideas()
          .filter(({mergedIntoTitle}) => mergedIntoTitle !== null)
          .map(({id}) => id)
      )
  )
  protected readonly requirementLabels = STAGE_REQUIREMENT_LABELS
  protected readonly isMergedOriginal = computed(
    () => (this.idea()?.mergedIntoTitle ?? null) !== null
  )
  protected readonly mergedInto = computed(
    () =>
      this.idea()?.links.find(
        ({relationship}) =>
          relationship === linkRelationshipSchema.enum['merged-into']
      )?.linkedIdea ?? null
  )
  private readonly stageIndex = computed(() => {
    const stage = this.idea()?.stage ?? null
    return isMovableStage(stage) && !this.isMergedOriginal()
      ? stages.indexOf(stage)
      : null
  })
  protected readonly nextStage = computed(() => {
    const index = this.stageIndex()
    return index === null ? undefined : stages[index + 1]
  })
  protected readonly earlierStages = computed(() =>
    stages.slice(0, this.stageIndex() ?? 0)
  )
  protected readonly linkProblemForm = form(
    signal<{problemId: string | null}>({problemId: null}),
    (link) => {
      requireProblem(link.problemId)
    },
    {
      submission: {
        action: async (link) => {
          const {problemId} = link().value()
          if (problemId === null) return
          if (
            await this.save((idea) => this.ideas.linkProblem(idea, problemId))
          ) {
            link().reset({problemId: null})
          }
        }
      }
    }
  )

  protected readonly graduateForm = form(
    signal({link: ''}),
    (graduation) => {
      validateGraduationLink(graduation.link)
    },
    {
      submission: {
        action: async (graduation) => {
          const link = graduation.link().value().trim()
          if (
            await this.changeStage((idea) => this.ideas.graduate(idea, link))
          ) {
            graduation().reset({link: ''})
          }
        }
      }
    }
  )

  protected readonly titleForm = form(
    signal({title: ''}),
    (rename) => {
      validateTitle(rename.title)
    },
    {
      submission: {
        action: async (rename) => {
          const title = rename.title().value().trim()
          const result = await this.saveWithResult((idea) =>
            this.ideas.rename(idea, title)
          )
          return result === 'title-taken'
            ? ideaTitleTakenError(rename.title)
            : undefined
        }
      }
    }
  )

  protected readonly coreStatementForm = form(
    signal({coreStatement: ''}),
    (rewrite) => {
      validateCoreStatement(rewrite.coreStatement)
    },
    {
      submission: {
        action: async (rewrite) => {
          const coreStatement = rewrite.coreStatement().value().trim()
          const rewritten = await this.save((idea) =>
            this.ideas.rewriteCoreStatement(idea, coreStatement)
          )
          // The rewrite turned the open Proposals stale.
          if (rewritten) await this.refreshAfterSave()
        }
      }
    }
  )

  protected readonly ideaTypeForm = form(
    signal<{ideaType: IdeaType | null}>({ideaType: null}),
    {
      submission: {
        action: async (retype) => {
          const {ideaType} = retype().value()
          if (ideaType === null) return
          await this.save((idea) => this.ideas.setIdeaType(idea, ideaType))
        }
      }
    }
  )

  protected readonly scaleForm = form(
    signal<{scale: Scale | null}>({scale: null}),
    (scaling) => {
      requireScale(scaling.scale)
    },
    {
      submission: {
        action: async (scaling) => {
          const {scale} = scaling().value()
          if (scale === null) return
          await this.save((idea) => this.ideas.setScale(idea, scale))
        }
      }
    }
  )

  protected readonly firstStepForm = form(
    signal({firstStep: ''}),
    (step) => {
      validateFirstStep(step.firstStep)
    },
    {
      submission: {
        action: async (step) => {
          const firstStep = step.firstStep().value().trim()
          await this.save((idea) => this.ideas.setFirstStep(idea, firstStep))
        }
      }
    }
  )

  private readonly savedTitle = computed(() => this.idea()?.title ?? '')

  private readonly savedCoreStatement = computed(
    () => this.idea()?.coreStatement ?? ''
  )

  // Only a change to the saved First Step refills the field, so another
  // change to the Idea leaves an unsaved draft alone.
  private readonly savedFirstStep = computed(() => this.idea()?.firstStep ?? '')

  constructor() {
    effect(() => {
      const ideaId = this.ideaId()
      untracked(() => {
        this.clearPreviousIdea()
      })
      void this.reload(ideaId)
    })
    effect(() => {
      this.titleForm().reset({title: this.savedTitle()})
    })
    effect(() => {
      this.coreStatementForm().reset({
        coreStatement: this.savedCoreStatement()
      })
    })
    effect(() => {
      this.ideaTypeForm().reset({ideaType: this.idea()?.ideaType ?? null})
    })
    effect(() => {
      this.scaleForm().reset({scale: this.idea()?.scale ?? null})
    })
    effect(() => {
      this.firstStepForm().reset({firstStep: this.savedFirstStep()})
    })
  }

  // A link to another Idea keeps this component, so nothing of the previous
  // Idea may stay: a draft would otherwise be saved to the wrong one.
  private clearPreviousIdea(): void {
    this.idea.set(null)
    this.proposals.set([])
    this.loadFailed.set(false)
    this.linkProblemForm().reset({problemId: null})
    this.graduateForm().reset({link: ''})
    this.firstStepForm().reset({firstStep: ''})
  }

  // Loads can answer out of order, so only the newest one is shown, and one
  // that was read before the latest save leaves the saved Idea alone.
  protected async reload(
    ideaId = this.ideaId(),
    failed = this.loadFailed
  ): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    this.changedElsewhere.set(false)
    this.deleteRefusal.set(null)
    this.briefCopyOutcome.set(null)
    this.saveFailed.set(false)
    this.refreshFailed.set(false)
    try {
      const [idea, problems, proposals, otherIdeasLoaded] = await Promise.all([
        this.ideas.get(ideaId),
        this.problemsService.list(),
        this.proposalsService.listOpen(ideaId),
        this.loadOtherIdeas()
      ])
      if (loadNumber !== this.latestLoadNumber) return
      this.idea.update((saved) =>
        saved?.id === idea.id && saved.version > idea.version ? saved : idea
      )
      this.allProblems.set(problems)
      this.proposals.set(proposals)
      this.otherIdeasLoaded.set(otherIdeasLoaded)
      this.loadFailed.set(false)
    } catch {
      if (loadNumber === this.latestLoadNumber) failed.set(true)
    }
  }

  // The change is saved, so a failed read must not hide the Idea.
  private refreshAfterSave(): Promise<void> {
    return this.reload(this.ideaId(), this.refreshFailed)
  }

  protected async unlinkProblem(idea: Idea, problemId: string): Promise<void> {
    await this.save(() => this.ideas.unlinkProblem(idea, problemId))
  }

  // Deleting an Idea leaves the version of an unlinked one alone, so a refused
  // Link may name an Idea that is gone: the reload takes it off the offer.
  protected readonly addLink = async (
    link: Pick<AddLink, 'type' | 'linkedIdeaId'>
  ): Promise<boolean> => {
    const added = await this.save((idea) => this.ideas.addLink(idea, link))
    if (!added) await this.loadOtherIdeas()
    return added
  }

  private async loadOtherIdeas(): Promise<boolean> {
    try {
      await this.ideas.load()
      return true
    } catch {
      return false
    }
  }

  protected async removeLink(idea: Idea, linkId: string): Promise<void> {
    if (await this.save(() => this.ideas.removeLink(idea, linkId))) {
      this.linksPanel()?.focusHeading()
    }
  }

  protected async clearFirstStep(idea: Idea): Promise<void> {
    if (await this.save(() => this.ideas.clearFirstStep(idea))) {
      this.firstStepField()?.nativeElement.focus()
    }
  }

  protected async moveTo(idea: Idea, stage: LifecycleStage): Promise<void> {
    await this.changeStage(() => this.ideas.moveStage(idea, stage))
  }

  protected copyHandOffBrief(handOffBrief: string): void {
    this.briefCopyOutcome.set(
      this.clipboard.copy(handOffBrief) ? 'copied' : 'failed'
    )
  }

  protected async shelve(idea: Idea): Promise<void> {
    await this.changeStage(() => this.ideas.shelve(idea))
  }

  protected async revive(idea: Idea): Promise<void> {
    await this.changeStage(() => this.ideas.revive(idea))
  }

  protected async delete(idea: Idea): Promise<void> {
    const config = new MatDialogConfig<ConfirmDialogData>()
    config.data = {
      title: 'Delete this Idea?',
      message: `“${idea.title}” and its whole history will be removed from the collection for good. Any Proposals for it are kept.`,
      confirmLabel: 'Delete'
    }
    const confirmed: unknown = await firstValueFrom(
      this.dialog.open(ConfirmDialogComponent, config).afterClosed()
    )
    if (confirmed !== true) return
    this.deleteRefusal.set(null)
    try {
      const {status} = await this.ideas.delete(idea)
      if (idea.id !== this.ideaId()) return
      if (status === 'conflict') {
        this.deleteRefusal.set('conflict')
        return
      }
      await this.router.navigateByUrl('/ideas')
    } catch {
      if (idea.id === this.ideaId()) this.deleteRefusal.set('failed')
    }
  }

  protected readonly addQuestion = (
    question: Pick<Question, 'text' | 'blocking'>
  ): Promise<boolean> =>
    this.save((idea) => this.ideas.addQuestion(idea, question))

  protected readonly editQuestion = ({
    id,
    text
  }: Pick<Question, 'id' | 'text'>): Promise<boolean> =>
    this.save((idea) => this.ideas.editQuestion(idea, id, text))

  protected readonly answerQuestion = ({
    id,
    answer
  }: QuestionAnswer): Promise<boolean> =>
    this.save((idea) => this.ideas.answerQuestion(idea, id, answer))

  protected async reopenQuestion(idea: Idea, questionId: string) {
    await this.save(() => this.ideas.reopenQuestion(idea, questionId))
  }

  protected async setQuestionBlocking(
    idea: Idea,
    {id, blocking}: Pick<Question, 'id' | 'blocking'>
  ): Promise<void> {
    if (
      !(await this.save(() =>
        this.ideas.setQuestionBlocking(idea, id, blocking)
      ))
    ) {
      this.questionsPanel()?.undoBlockingChange()
    }
  }

  protected readonly addNote = (text: string): Promise<boolean> =>
    this.save((idea) => this.ideas.addNote(idea, text))

  protected readonly addAssumption = (text: string): Promise<boolean> =>
    this.save((idea) => this.ideas.addAssumption(idea, text))

  protected readonly editAssumption = ({
    id,
    text
  }: Pick<Assumption, 'id' | 'text'>): Promise<boolean> =>
    this.save((idea) => this.ideas.editAssumption(idea, id, text))

  protected readonly setAssumptionState = ({
    assumptionId,
    ...change
  }: Pick<
    SetAssumptionState,
    'assumptionId' | 'state' | 'note'
  >): Promise<boolean> =>
    this.save((idea) =>
      this.ideas.setAssumptionState(idea, assumptionId, change)
    )

  protected readonly approveProposal = ({
    proposalId,
    ...approval
  }: ApproveProposal): Promise<boolean> =>
    this.decide(proposalId, () =>
      this.proposalsService.approve(proposalId, approval)
    )

  protected readonly rejectProposal = ({
    proposalId,
    ...rejection
  }: RejectProposal): Promise<boolean> =>
    this.decide(proposalId, () =>
      this.proposalsService.reject(proposalId, rejection)
    )

  private async decide(
    proposalId: string,
    write: () => Promise<WriteOutcome<Proposal>>
  ): Promise<boolean> {
    if ((await this.attemptWrite(write)) === null) return false
    this.proposals.update((open) => open.filter(({id}) => id !== proposalId))
    await this.refreshAfterSave()
    return true
  }

  // The button that changed the stage may leave with the old stage, so focus
  // moves to the new stage, which a screen reader then reads out.
  private async changeStage(
    write: (idea: Idea) => Promise<WriteOutcome<Idea>>
  ): Promise<boolean> {
    const changed = await this.save(write)
    if (changed) {
      afterNextRender(() => this.currentStage()?.nativeElement.focus(), {
        injector: this.injector
      })
    }
    return changed
  }

  private async save(
    write: (idea: Idea) => Promise<WriteOutcome<Idea> | TitleTakenOutcome>
  ): Promise<boolean> {
    return (await this.saveWithResult(write)) === 'saved'
  }

  private async saveWithResult(
    write: (idea: Idea) => Promise<WriteOutcome<Idea> | TitleTakenOutcome>
  ): Promise<SaveResult> {
    const idea = this.idea()
    if (idea === null) return 'not-saved'
    const outcome = await this.attemptWrite(() => write(idea))
    if (outcome === null) return 'not-saved'
    if (outcome.status === 'title-taken') return 'title-taken'
    this.idea.set(outcome.value)
    return 'saved'
  }

  // Null when nothing was saved, which the page then says in an alert, or when
  // the person has gone to another Idea, which the answer must not touch.
  private async attemptWrite<T>(
    write: () => Promise<WriteOutcome<T> | TitleTakenOutcome>
  ): Promise<{status: 'saved'; value: T} | TitleTakenOutcome | null> {
    const ideaId = this.idea()?.id
    this.saveFailed.set(false)
    try {
      const outcome = await write()
      if (ideaId !== this.ideaId()) return null
      if (outcome.status !== 'conflict') return outcome
      this.changedElsewhere.set(true)
    } catch {
      if (ideaId !== this.ideaId()) return null
      this.saveFailed.set(true)
    }
    return null
  }
}
