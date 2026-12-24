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
import {MatButton} from '@angular/material/button'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatDialog, MatDialogConfig} from '@angular/material/dialog'
import {MatOption, MatSelect} from '@angular/material/select'
import {Router, RouterLink} from '@angular/router'
import type {AddLink} from '@alexandria/common/add-link-schema'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Assumption} from '@alexandria/common/assumption-schema'
import type {CustomBuildingSet} from '@alexandria/common/custom-building-set-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMergedOriginal as isIdeaMergedOriginal} from '@alexandria/common/is-merged-original'
import {linkRelationshipSchema} from '@alexandria/common/link-relationship-schema'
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
import type {SaveResult} from '../../../shared/models/save-result'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {ProblemsService} from '../../../shared/services/problems.service'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {HasRefutedAssumptionPipe} from '../../pipes/has-refuted-assumption.pipe'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import type {QuestionAnswer} from '../../models/question-answer'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import {IdeasService} from '../../services/ideas.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {requireScale} from '../../validation/require-scale'
import {buildIdeaTitleTakenError} from '../../../shared/validation/build-idea-title-taken-error'
import {validateCoreStatement} from '../../../shared/validation/validate-core-statement'
import {validateIdeaTitle} from '../../../shared/validation/validate-idea-title'
import {CoreStatementFieldComponent} from '../core-statement-field/core-statement-field.component'
import {IdeaAssumptionsComponent} from '../idea-assumptions/idea-assumptions.component'
import {IdeaContributionsComponent} from '../idea-contributions/idea-contributions.component'
import {IdeaFirstStepComponent} from '../idea-first-step/idea-first-step.component'
import {IdeaHandOffBriefComponent} from '../idea-hand-off-brief/idea-hand-off-brief.component'
import {IdeaLinksComponent} from '../idea-links/idea-links.component'
import {IdeaProblemsComponent} from '../idea-problems/idea-problems.component'
import {IdeaProposalsComponent} from '../idea-proposals/idea-proposals.component'
import {IdeaQuestionsComponent} from '../idea-questions/idea-questions.component'
import {IdeaStageComponent} from '../idea-stage/idea-stage.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'

const {graduated} = lifecycleStageSchema.enum
const {other} = ideaTypeSchema.enum

@Component({
  selector: 'alx-idea-detail',
  imports: [
    CoreStatementFieldComponent,
    FormField,
    FormRoot,
    HasRefutedAssumptionPipe,
    IdeaAssumptionsComponent,
    IdeaContributionsComponent,
    IdeaFirstStepComponent,
    IdeaHandOffBriefComponent,
    IdeaLinksComponent,
    IdeaProblemsComponent,
    IdeaProposalsComponent,
    IdeaQuestionsComponent,
    IdeaStageComponent,
    MatButton,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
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
  private readonly dialog = inject(MatDialog)
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  readonly ideaId = input.required<string>()
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly graduated = graduated
  protected readonly scaleLabels = SCALE_LABELS
  protected readonly scales = scaleSchema.options
  protected readonly idea = signal<Idea | null>(null)
  protected readonly proposals = signal<Proposal[]>([])
  protected readonly customBuildingSet = signal<CustomBuildingSet | null>(null)
  protected readonly loadFailed = signal(false)
  protected readonly saveFailed = signal(false)
  protected readonly refreshFailed = signal(false)
  protected readonly changedElsewhere = signal(false)
  protected readonly deleteRefusal = signal<'conflict' | 'failed' | null>(null)
  private readonly otherIdeasLoaded = signal(false)
  private latestLoadNumber = 0
  protected readonly allProblems = signal<Problem[]>([])
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  private readonly questionsPanel = viewChild(IdeaQuestionsComponent)
  private readonly linksPanel = viewChild(IdeaLinksComponent)
  private readonly firstStepPanel = viewChild(IdeaFirstStepComponent)
  private readonly stagePanel = viewChild(IdeaStageComponent)
  protected readonly linkableIdeas = computed(() =>
    this.otherIdeasLoaded()
      ? this.ideas
          .ideas()
          .filter(
            (idea) => idea.id !== this.ideaId() && !isIdeaMergedOriginal(idea)
          )
          .sort((one, other) => one.title.localeCompare(other.title))
      : null
  )
  protected readonly mergedOriginalIds = computed(
    () =>
      new Set(
        this.ideas
          .ideas()
          .filter(isIdeaMergedOriginal)
          .map(({id}) => id)
      )
  )
  protected readonly isMergedOriginal = computed(() => {
    const idea = this.idea()
    return idea !== null && isIdeaMergedOriginal(idea)
  })
  protected readonly mergedInto = computed(
    () =>
      this.idea()?.links.find(
        ({relationship}) =>
          relationship === linkRelationshipSchema.enum['merged-into']
      )?.linkedIdea ?? null
  )

  protected readonly titleForm = form(
    signal({title: ''}),
    (rename) => {
      validateIdeaTitle(rename.title)
    },
    {
      submission: {
        action: async (rename) => {
          const title = rename.title().value().trim()
          const result = await this.saveWithResult((idea) =>
            this.ideas.rename(idea, title)
          )
          return result === 'title-taken'
            ? buildIdeaTitleTakenError(rename.title)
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
          const retyped = await this.save((idea) =>
            this.ideas.setIdeaType(idea, ideaType)
          )
          // Its open Merge Proposals turned stale.
          if (retyped && ideaType === other) void this.refreshAfterSave()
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

  private readonly savedTitle = computed(() => this.idea()?.title ?? '')

  private readonly savedCoreStatement = computed(
    () => this.idea()?.coreStatement ?? ''
  )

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
  }

  // A link to another Idea keeps this component, so nothing of the previous
  // Idea may stay: a draft would otherwise be saved to the wrong one. The panels
  // leave while no Idea is shown, and their drafts with them.
  private clearPreviousIdea(): void {
    this.idea.set(null)
    this.proposals.set([])
    this.customBuildingSet.set(null)
    this.loadFailed.set(false)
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
    this.saveFailed.set(false)
    this.refreshFailed.set(false)
    try {
      const [idea, problems, proposals, customBuildingSet, otherIdeasLoaded] =
        await Promise.all([
          this.ideas.get(ideaId),
          this.problemsService.list(),
          this.proposalsService.listOpenForIdea(ideaId),
          this.ideas.getBuildingSet(ideaId),
          this.loadOtherIdeas()
        ])
      if (loadNumber !== this.latestLoadNumber) return
      this.idea.update((saved) =>
        saved?.id === idea.id && saved.version > idea.version ? saved : idea
      )
      this.allProblems.set(problems)
      this.proposals.set(proposals)
      this.customBuildingSet.set(customBuildingSet)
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

  protected readonly linkProblem = (problemId: string): Promise<boolean> =>
    this.save((idea) => this.ideas.linkProblem(idea, problemId))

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

  protected readonly saveFirstStep = (firstStep: string): Promise<boolean> =>
    this.save((idea) => this.ideas.setFirstStep(idea, firstStep))

  protected async clearFirstStep(idea: Idea): Promise<void> {
    if (await this.save(() => this.ideas.clearFirstStep(idea))) {
      this.firstStepPanel()?.focusField()
    }
  }

  protected readonly graduate = async (link: string): Promise<boolean> => {
    const hasGraduated = await this.changeStage((idea) =>
      this.ideas.graduate(idea, link)
    )
    // Its open Merge Proposals turned stale.
    if (hasGraduated) void this.refreshAfterSave()
    return hasGraduated
  }

  protected async moveTo(idea: Idea, stage: LifecycleStage): Promise<void> {
    await this.changeStage(() => this.ideas.moveStage(idea, stage))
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
  }: ApproveProposal): Promise<SaveResult> =>
    this.decide(proposalId, () =>
      this.proposalsService.approve(proposalId, approval)
    )

  protected readonly rejectProposal = async ({
    proposalId,
    ...rejection
  }: RejectProposal): Promise<boolean> =>
    (await this.decide(proposalId, () =>
      this.proposalsService.reject(proposalId, rejection)
    )) === 'saved'

  private async decide(
    proposalId: string,
    write: () => Promise<WriteOutcome<Proposal> | TitleTakenOutcome>
  ): Promise<SaveResult> {
    const ideaId = this.ideaId()
    const outcome = await this.attemptWrite(write)
    if (outcome === null) return 'not-saved'
    if (outcome.status === 'title-taken') return 'title-taken'
    this.proposals.update((open) => open.filter(({id}) => id !== proposalId))
    await this.refreshAfterSave()
    // An approved Merge froze this Idea, so the panel that would take over the
    // focus leaves with the Proposal.
    if (ideaId === this.ideaId() && this.isMergedOriginal()) this.focusHeading()
    return 'saved'
  }

  private focusHeading(): void {
    afterNextRender(() => this.heading()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  private async changeStage(
    write: (idea: Idea) => Promise<WriteOutcome<Idea>>
  ): Promise<boolean> {
    const changed = await this.save(write)
    if (changed) this.stagePanel()?.focusCurrentStage()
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
