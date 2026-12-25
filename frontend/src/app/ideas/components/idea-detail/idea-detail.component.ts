import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton, MatIconButton} from '@angular/material/button'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatMenu, MatMenuItem, MatMenuTrigger} from '@angular/material/menu'
import {MatOption, MatSelect} from '@angular/material/select'
import {Router, RouterLink} from '@angular/router'
import type {AddLink} from '@alexandria/common/add-link-schema'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Assumption} from '@alexandria/common/assumption-schema'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import type {CustomBuildingSet} from '@alexandria/common/custom-building-set-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMergedOriginal as isIdeaMergedOriginal} from '@alexandria/common/is-merged-original'
import {isMovableStage} from '@alexandria/common/is-movable-stage'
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
import type {Scale} from '@alexandria/common/scale-schema'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {ConfirmationService} from '../../../shared/services/confirmation.service'
import {MessageService} from '../../../shared/services/message.service'
import type {SaveResult} from '../../../shared/models/save-result'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {ProblemsService} from '../../../shared/services/problems.service'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {HasRefutedAssumptionPipe} from '../../pipes/has-refuted-assumption.pipe'
import type {QuestionAnswer} from '../../models/question-answer'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import {IdeaVisitsService} from '../../services/idea-visits.service'
import {IdeasService} from '../../services/ideas.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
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
import {IdeaScaleComponent} from '../idea-scale/idea-scale.component'
import {IdeaStageComponent} from '../idea-stage/idea-stage.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'

const {graduated} = lifecycleStageSchema.enum
const stages = lifecycleStageSchema.options
const {other} = ideaTypeSchema.enum

@Component({
  selector: 'alx-idea-detail',
  imports: [
    BuildingComponent,
    CoreStatementFieldComponent,
    FormField,
    FormRoot,
    HasRefutedAssumptionPipe,
    IconComponent,
    IdeaBuildingPipe,
    IdeaAssumptionsComponent,
    IdeaContributionsComponent,
    IdeaFirstStepComponent,
    IdeaHandOffBriefComponent,
    IdeaLinksComponent,
    IdeaProblemsComponent,
    IdeaProposalsComponent,
    IdeaQuestionsComponent,
    IdeaScaleComponent,
    IdeaStageComponent,
    MatButton,
    MatFormField,
    MatIconButton,
    MatLabel,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MatOption,
    MatSelect,
    PageFocusDirective,
    RouterLink,
    TitleFieldComponent
  ],
  templateUrl: './idea-detail.component.html',
  styleUrl: './idea-detail.component.scss'
})
export class IdeaDetailComponent {
  private readonly ideas = inject(IdeasService)
  private readonly visits = inject(IdeaVisitsService)
  private readonly problemsService = inject(ProblemsService)
  private readonly proposalsService = inject(ProposalsService)
  private readonly confirmations = inject(ConfirmationService)
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  readonly ideaId = input.required<string>()
  /** The id of the Problem whose street led here, from `?problem=` in the address. */
  readonly problem = input<string>()
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly graduated = graduated
  protected readonly idea = signal<Idea | null>(null)
  protected readonly proposals = signal<Proposal[]>([])
  protected readonly customBuildingSet = signal<CustomBuildingSet | null>(null)
  protected readonly loadFailure = signal<'gone' | 'failed' | null>(null)
  // The form the last change gave the Building, if that change was a move:
  // it lets the Building grow.
  protected readonly grownForm = signal<BuildingForm | null>(null)
  protected readonly grown = computed(() => {
    const idea = this.idea()
    return idea !== null && this.grownForm() === chooseBuildingForm(idea)
  })
  protected readonly saveFailed = signal(false)
  protected readonly refreshFailed = signal(false)
  protected readonly changedElsewhere = signal(false)
  protected readonly deleteRefusal = signal<'conflict' | 'failed' | null>(null)
  private readonly otherIdeasLoaded = signal(false)
  private latestLoadNumber = 0
  protected readonly allProblems = signal<Problem[]>([])
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  private readonly moreButton = viewChild<
    unknown,
    ElementRef<HTMLButtonElement>
  >('more', {read: ElementRef})
  private readonly questionsPanel = viewChild(IdeaQuestionsComponent)
  private readonly problemsPanel = viewChild(IdeaProblemsComponent)
  private readonly scalePanel = viewChild(IdeaScaleComponent)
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
  protected readonly problemLedHere = computed(() =>
    this.idea()?.problems.find(({id}) => id === this.problem())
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
  // The originals are drawn as they stand in the list, once that is loaded.
  protected readonly mergedFrom = computed(() => {
    const ideas = this.ideas.ideas()
    return (this.idea()?.links ?? [])
      .filter(
        ({relationship}) =>
          relationship === linkRelationshipSchema.enum['merged-from']
      )
      .map(({linkedIdea}) => ({
        ...linkedIdea,
        listed: ideas.find(({id}) => id === linkedIdea.id) ?? null
      }))
  })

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
  }

  // A link to another Idea keeps this component, so nothing of the previous
  // Idea may stay: a draft would otherwise be saved to the wrong one. The panels
  // leave while no Idea is shown, and their drafts with them.
  private clearPreviousIdea(): void {
    this.idea.set(null)
    this.proposals.set([])
    this.customBuildingSet.set(null)
    this.loadFailure.set(null)
    this.grownForm.set(null)
  }

  // Loads can answer out of order, so only the newest one is shown, and one
  // that was read before the latest save leaves the saved Idea alone.
  protected async reload(
    ideaId = this.ideaId(),
    afterSave = false
  ): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    this.changedElsewhere.set(false)
    this.deleteRefusal.set(null)
    this.saveFailed.set(false)
    this.refreshFailed.set(false)
    if (!afterSave) this.loadFailure.set(null)
    const ideaRead = this.ideas.get(ideaId)
    const otherReads = Promise.all([
      this.problemsService.list(),
      this.proposalsService.listOpenForIdea(ideaId),
      this.ideas.getBuildingSet(ideaId),
      this.loadOtherIdeas()
    ])
    // A gone Idea is told from its own read, whatever the others answer.
    otherReads.catch(() => undefined)
    try {
      const idea = await ideaRead
      if (idea === null) {
        if (loadNumber === this.latestLoadNumber) this.showAsGone()
        return
      }
      const [problems, proposals, customBuildingSet, otherIdeasLoaded] =
        await otherReads
      if (loadNumber !== this.latestLoadNumber) return
      this.idea.update((saved) =>
        saved?.id === idea.id && saved.version > idea.version ? saved : idea
      )
      this.visits.rememberVisit(idea.id)
      this.allProblems.set(problems)
      this.proposals.set(proposals)
      this.customBuildingSet.set(customBuildingSet)
      this.otherIdeasLoaded.set(otherIdeasLoaded)
      this.loadFailure.set(null)
    } catch {
      if (loadNumber !== this.latestLoadNumber) return
      if (afterSave) this.refreshFailed.set(true)
      else this.loadFailure.set('failed')
    }
  }

  private showAsGone(): void {
    this.idea.set(null)
    this.loadFailure.set('gone')
  }

  // The change is saved, so a failed read must not hide the Idea.
  private refreshAfterSave(): Promise<void> {
    return this.reload(this.ideaId(), true)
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
    const previousStage = idea.stage
    if (!(await this.changeStage(() => this.ideas.moveStage(idea, stage)))) {
      return
    }
    this.showWithUndo(idea, `Moved to ${STAGE_LABELS[stage]}`, () =>
      isMovableStage(previousStage)
        ? this.moveStageByStage(stage, previousStage)
        : false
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
    for (const stage of path) {
      const moved = await this.changeStage((idea) =>
        this.ideas.moveStage(idea, stage)
      )
      if (!moved) return false
    }
    return true
  }

  protected async shelve(idea: Idea): Promise<void> {
    if (!(await this.changeStage(() => this.ideas.shelve(idea)))) return
    this.showWithUndo(idea, 'Shelved', () =>
      this.changeStage((shelved) => this.ideas.revive(shelved))
    )
  }

  protected async revive(idea: Idea): Promise<void> {
    if (!(await this.changeStage(() => this.ideas.revive(idea)))) return
    this.showWithUndo(
      idea,
      idea.shelvedFrom === null
        ? 'Revived'
        : `Revived to ${STAGE_LABELS[idea.shelvedFrom]}`,
      () => this.changeStage((revived) => this.ideas.shelve(revived))
    )
  }

  protected async chooseScale(idea: Idea, scale: Scale): Promise<void> {
    const previous = idea.scale
    if (!(await this.save(() => this.ideas.setScale(idea, scale)))) {
      this.scalePanel()?.undoChoice()
      return
    }
    const text = `Scale is now ${SCALE_LABELS[scale]}`
    // The backend can't clear a Scale, so the first choice has no way back.
    if (previous === null) {
      this.messages.show({text})
      return
    }
    this.showWithUndo(idea, text, () =>
      this.save((scaled) => this.ideas.setScale(scaled, previous))
    )
  }

  // An Undo may be pressed after the person went on to another Idea, which it
  // must not change.
  private showWithUndo(
    {id}: Idea,
    text: string,
    undo: () => Promise<boolean> | boolean
  ): void {
    this.messages.show({
      text,
      undo: {run: async () => id === this.idea()?.id && (await undo())}
    })
  }

  protected openRequirement(requirement: StageRequirement): void {
    switch (requirement) {
      case 'problem':
        this.problemsPanel()?.focusForm()
        break
      case 'scale':
        this.scalePanel()?.focusFirstChoice()
        break
      case 'answered-blocking-questions':
        this.questionsPanel()?.focusFirstOpenBlockingQuestion()
        break
      case 'first-step':
        this.firstStepPanel()?.focusField()
        break
    }
  }

  protected async delete(idea: Idea): Promise<void> {
    const moreButton = this.moreButton()?.nativeElement
    const confirmed = await this.confirmations.confirm({
      title: `Delete “${idea.title}”?`,
      message: `Its Questions, Assumptions, Notes and history go with it. ${this.nameStaleProposals()}This can’t be undone.`,
      confirmLabel: 'Delete for good',
      cancelLabel: 'Keep it',
      deletes: true,
      ...(moreButton === undefined ? {} : {returnFocusTo: moreButton})
    })
    if (!confirmed) return
    this.deleteRefusal.set(null)
    try {
      const {status} = await this.ideas.delete(idea)
      if (idea.id !== this.ideaId()) return
      if (status === 'conflict') {
        this.deleteRefusal.set('conflict')
        return
      }
      await this.router.navigateByUrl('/ideas')
      // Shown after the page change, which closes any message.
      this.messages.show({text: `“${idea.title}” deleted`})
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

  private nameStaleProposals(): string {
    const count = this.proposals().length
    if (count === 0) return ''
    return count === 1
      ? 'Its open Proposal turns stale. '
      : `Its ${count.toString()} open Proposals turn stale. `
  }

  private async changeStage(
    write: (idea: Idea) => Promise<WriteOutcome<Idea>>
  ): Promise<boolean> {
    const before = this.idea()
    const changed = await this.save(write)
    const after = this.idea()
    if (!changed || before === null || after === null) return changed
    this.stagePanel()?.focusCurrentStage()
    const form = chooseBuildingForm(after)
    if (form !== chooseBuildingForm(before)) this.grownForm.set(form)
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
    this.grownForm.set(null)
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
