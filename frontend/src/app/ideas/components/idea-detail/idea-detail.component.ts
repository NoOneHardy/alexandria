import {DOCUMENT} from '@angular/common'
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
  viewChild,
  viewChildren
} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {
  form,
  FormField,
  FormRoot,
  type SchemaPath,
  validate
} from '@angular/forms/signals'
import {MatButton, MatIconButton} from '@angular/material/button'
import {MatMenu, MatMenuItem, MatMenuTrigger} from '@angular/material/menu'
import {MatRadioButton, MatRadioGroup} from '@angular/material/radio'
import {Router, RouterLink} from '@angular/router'
import type {AddLink} from '@alexandria/common/add-link-schema'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Assumption} from '@alexandria/common/assumption-schema'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import type {CustomBuildingSet} from '@alexandria/common/custom-building-set-schema'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {coreStatementSchema} from '@alexandria/common/core-statement-schema'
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
import type {Link} from '@alexandria/common/link-schema'
import {linkTypeSchema} from '@alexandria/common/link-type-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {Question} from '@alexandria/common/question-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {SummaryRowComponent} from '../../../shared/components/summary-row/summary-row.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {ConfirmationService} from '../../../shared/services/confirmation.service'
import {DraftService} from '../../../shared/services/draft.service'
import {SessionService} from '../../../shared/services/session.service'
import {IDEA_TITLE_TAKEN_MESSAGE} from '../../../shared/validation/idea-title-taken-message'
import {FormOpenerDirective} from '../../directives/form-opener.directive'
import {OpenFormDirective} from '../../directives/open-form.directive'
import {MessageService} from '../../../shared/services/message.service'
import type {SaveResult} from '../../../shared/models/save-result'
import type {Message} from '../../../shared/models/message'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {ProblemsService} from '../../../shared/services/problems.service'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import type {IdeaRow} from '../../models/idea-row'
import type {SaveRefusal} from '../../models/save-refusal'
import {ContributionSummaryPipe} from '../../pipes/contribution-summary.pipe'
import {HasNotePipe} from '../../pipes/has-note.pipe'
import {HasRefutedAssumptionPipe} from '../../pipes/has-refuted-assumption.pipe'
import {IdeaRowSummaryPipe} from '../../pipes/idea-row-summary.pipe'
import type {OvertakenProposal} from '../../models/overtaken-proposal'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {OvertakenProposalsService} from '../../services/overtaken-proposals.service'
import type {QuestionAnswer} from '../../models/question-answer'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {MenuFocusDirective} from '../../../shared/directives/menu-focus.directive'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import {IdeaVisitsService} from '../../services/idea-visits.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {validateCoreStatement} from '../../../shared/validation/validate-core-statement'
import {validateIdeaTitle} from '../../../shared/validation/validate-idea-title'
import {IdeaDraftFormComponent} from '../idea-draft-form/idea-draft-form.component'
import {IdeaAssumptionsComponent} from '../idea-assumptions/idea-assumptions.component'
import {IdeaFirstStepComponent} from '../idea-first-step/idea-first-step.component'
import {IdeaGraduationComponent} from '../idea-graduation/idea-graduation.component'
import {IdeaHandOffBriefComponent} from '../idea-hand-off-brief/idea-hand-off-brief.component'
import {IdeaHistoryComponent} from '../idea-history/idea-history.component'
import {IdeaLinksComponent} from '../idea-links/idea-links.component'
import {IdeaNotesComponent} from '../idea-notes/idea-notes.component'
import {IdeaProblemsComponent} from '../idea-problems/idea-problems.component'
import {IdeaProposalsComponent} from '../idea-proposals/idea-proposals.component'
import {IdeaQuestionsComponent} from '../idea-questions/idea-questions.component'
import {IdeaScaleComponent} from '../idea-scale/idea-scale.component'
import {IdeaStageComponent} from '../idea-stage/idea-stage.component'
import {IdeaSaveRefusalComponent} from '../idea-save-refusal/idea-save-refusal.component'

const {ready, graduated} = lifecycleStageSchema.enum
const stages = lifecycleStageSchema.options
const {other} = ideaTypeSchema.enum
const {merge, 'core-statement-rewrite': rewrite} = proposalKindSchema.enum
const MORE_BUTTON_ID = 'more-for-idea'
const SHOWN_CHANGES_MAX = 3
const CHANGE_MAX_LENGTH = 140
// How long a change without a form may take before the page says that it is
// being saved.
const SAVING_MESSAGE_DELAY = 400
const SAVING_TEXT = 'Saving …'

@Component({
  selector: 'alx-idea-detail',
  imports: [
    BuildingComponent,
    IdeaDraftFormComponent,
    FormField,
    FormOpenerDirective,
    FormRoot,
    HasNotePipe,
    HasRefutedAssumptionPipe,
    IconComponent,
    IdeaBuildingPipe,
    IdeaAssumptionsComponent,
    IdeaFirstStepComponent,
    IdeaGraduationComponent,
    IdeaHandOffBriefComponent,
    IdeaHistoryComponent,
    IdeaLinksComponent,
    IdeaNotesComponent,
    IdeaProblemsComponent,
    IdeaProposalsComponent,
    IdeaQuestionsComponent,
    IdeaScaleComponent,
    IdeaRowSummaryPipe,
    IdeaStageComponent,
    IdeaSaveRefusalComponent,
    MatButton,
    MatIconButton,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MenuFocusDirective,
    MatRadioButton,
    MatRadioGroup,
    OpenFormDirective,
    PageFocusDirective,
    RouterLink,
    SummaryRowComponent
  ],
  templateUrl: './idea-detail.component.html',
  styleUrl: './idea-detail.component.scss',
  host: {'[class.graduated]': 'hasGraduated()'},
  providers: [
    IdeaFormsService,
    OvertakenProposalsService,
    ContributionSummaryPipe
  ]
})
export class IdeaDetailComponent {
  private readonly ideas = inject(IdeasService)
  private readonly visits = inject(IdeaVisitsService)
  private readonly problemsService = inject(ProblemsService)
  private readonly proposalsService = inject(ProposalsService)
  private readonly confirmations = inject(ConfirmationService)
  private readonly messages = inject(MessageService)
  protected readonly forms = inject(IdeaFormsService)
  private readonly drafts = inject(DraftService)
  private readonly overtakenService = inject(OvertakenProposalsService)
  private readonly session = inject(SessionService)
  private readonly contributionSummary = inject(ContributionSummaryPipe)
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  private readonly document = inject(DOCUMENT)
  readonly ideaId = input.required<string>()
  /** The id of the Problem whose street led here, from `?problem=` in the address. */
  readonly problem = input<string>()
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly otherType = other
  protected readonly moreButtonId = MORE_BUTTON_ID
  protected readonly titleLimit = TITLE_MAX_LENGTH
  protected readonly coreStatementLimit = CORE_STATEMENT_MAX_LENGTH
  // The Title the backend last refused as taken: it stays refused until it is
  // changed.
  private readonly takenTitle = signal<string | null>(null)
  protected readonly validateTitle = (title: SchemaPath<string>): void => {
    validateIdeaTitle(title)
    validate(title, ({value}) =>
      value().trim() === this.takenTitle()
        ? {kind: 'taken', message: IDEA_TITLE_TAKEN_MESSAGE}
        : undefined
    )
  }
  protected readonly validateCoreStatement = validateCoreStatement
  protected readonly titleKey = computed(() => this.forms.buildKey('title'))
  protected readonly coreStatementKey = computed(() =>
    this.forms.buildKey('core-statement')
  )
  protected readonly ideaTypeKey = computed(() =>
    this.forms.buildKey('idea-type')
  )
  // The rows that are open: set when an Idea is first shown, then only by the
  // person, so no row closes under their hands once its part is filled in.
  protected readonly openRows = signal<ReadonlySet<IdeaRow>>(new Set())
  protected readonly idea = signal<Idea | null>(null)
  protected readonly proposals = signal<Proposal[]>([])
  protected readonly proposalsLoadFailed = signal(false)
  protected readonly overtakenProposals = this.overtakenService.proposals
  protected readonly customBuildingSet = signal<CustomBuildingSet | null>(null)
  protected readonly loadFailure = signal<'gone' | 'failed' | null>(null)
  // The form the last change gave the Building, if that change was a move:
  // it lets the Building grow.
  protected readonly grownForm = signal<BuildingForm | null>(null)
  protected readonly grown = computed(() => {
    const idea = this.idea()
    return idea !== null && this.grownForm() === chooseBuildingForm(idea)
  })
  protected readonly refreshFailed = signal(false)
  protected readonly deleteRefusal = signal<'conflict' | 'failed' | null>(null)
  private readonly otherIdeasLoaded = signal(false)
  private latestLoadNumber = 0
  private latestProposalsReloadNumber = 0
  // One change at a time: a second one waits, since it needs the version the
  // first one answers with.
  private lastWrite: Promise<unknown> = Promise.resolve()
  private waitingWrites = 0
  protected readonly allProblems = signal<Problem[]>([])
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  private readonly moreButton = viewChild<
    unknown,
    ElementRef<HTMLButtonElement>
  >('more', {read: ElementRef})
  private readonly ideaTypeChoices = viewChildren(MatRadioButton)
  private readonly questionsPanel = viewChild(IdeaQuestionsComponent)
  private readonly problemsPanel = viewChild(IdeaProblemsComponent)
  private readonly scalePanel = viewChild(IdeaScaleComponent)
  private readonly linksPanel = viewChild(IdeaLinksComponent)
  private readonly firstStepPanel = viewChild(IdeaFirstStepComponent)
  private readonly stagePanel = viewChild(IdeaStageComponent)
  private readonly graduationPanel = viewChild(IdeaGraduationComponent)
  private readonly history = viewChild(IdeaHistoryComponent)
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
  protected readonly hasGraduated = computed(
    () => this.idea()?.stage === graduated
  )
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

  protected readonly ideaTypeForm = form(
    signal<{ideaType: IdeaType | null}>({ideaType: null}),
    {
      submission: {
        action: async (retype) => {
          const {ideaType} = retype().value()
          if (ideaType === null) return
          const formKey = this.ideaTypeKey()
          const changed = await this.forms.sendFrom(formKey, () =>
            this.changeIdeaType(ideaType)
          )
          if (changed) this.forms.close(formKey)
        }
      }
    }
  )

  private readonly savedIdeaType = computed(() => this.idea()?.ideaType ?? null)

  constructor() {
    this.reloadWhenLinkedByNewIdea()
    effect(() => {
      const ideaId = this.ideaId()
      untracked(() => {
        this.clearPreviousIdea(ideaId)
      })
      void this.reload(ideaId)
    })
    effect(() => {
      this.ideaTypeForm().reset({ideaType: this.savedIdeaType()})
    })
    this.forms.newVersionRequested.pipe(takeUntilDestroyed()).subscribe(() => {
      void this.loadNewVersion()
    })
  }

  // A link to another Idea keeps this component, so nothing of the previous
  // Idea may stay: a draft would otherwise be saved to the wrong one. The panels
  // leave while no Idea is shown, and their drafts with them.
  private clearPreviousIdea(ideaId: string): void {
    this.forms.startOverFor(ideaId)
    this.takenTitle.set(null)
    this.openRows.set(new Set())
    this.idea.set(null)
    this.proposals.set([])
    this.proposalsLoadFailed.set(false)
    this.overtakenService.startOver()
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
    this.forms.clearRefusal()
    this.deleteRefusal.set(null)
    this.refreshFailed.set(false)
    if (!afterSave) this.loadFailure.set(null)
    const ideaRead = this.ideas.get(ideaId)
    const otherReads = Promise.all([
      this.problemsService.list(),
      this.readProposals(ideaId),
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
      if (this.idea() === null) {
        this.openRows.set(listRowsToOpen(idea))
        this.reopenInterruptedForm()
      }
      this.idea.update((saved) =>
        saved?.id === idea.id && saved.version > idea.version ? saved : idea
      )
      this.visits.rememberVisit(idea.id)
      this.allProblems.set(problems)
      this.showProposals(proposals)
      this.customBuildingSet.set(customBuildingSet)
      this.otherIdeasLoaded.set(otherIdeasLoaded)
      this.loadFailure.set(null)
    } catch {
      if (loadNumber !== this.latestLoadNumber) return
      if (afterSave) this.refreshFailed.set(true)
      else this.loadFailure.set('failed')
    }
  }

  // The rest of the page works without the Proposals. Null says that they
  // could not be read.
  private async readProposals(ideaId: string): Promise<Proposal[] | null> {
    try {
      return await this.proposalsService.listOpenForIdea(ideaId)
    } catch {
      return null
    }
  }

  private showProposals(proposals: Proposal[] | null): void {
    this.proposalsLoadFailed.set(proposals === null)
    // The ones shown before may have been decided or turned stale since.
    this.proposals.set(proposals ?? [])
    const idea = this.idea()
    if (idea !== null) this.overtakenService.showOvertaken(idea, proposals)
  }

  protected async reloadProposals(): Promise<void> {
    const loadNumber = this.latestLoadNumber
    const reloadNumber = ++this.latestProposalsReloadNumber
    const proposals = await this.readProposals(this.ideaId())
    if (
      loadNumber !== this.latestLoadNumber ||
      reloadNumber !== this.latestProposalsReloadNumber
    ) {
      return
    }
    if (proposals === null) {
      this.messages.show({text: 'The Proposals still can’t be loaded'})
      return
    }
    this.showProposals(proposals)
    this.focusHeadingIfFocusIsLost()
  }

  private showAsGone(): void {
    this.idea.set(null)
    this.loadFailure.set('gone')
  }

  // A new Idea can be captured over this page and linked to the Idea it shows.
  private reloadWhenLinkedByNewIdea(): void {
    let knownIds = this.ideas.lastLinkedIds()
    effect(() => {
      const linkedIds = this.ideas.lastLinkedIds()
      if (linkedIds === knownIds) return
      knownIds = linkedIds
      if (linkedIds.includes(untracked(this.ideaId))) {
        void untracked(() => this.refreshAfterSave())
      }
    })
  }

  // The change is saved, so a failed read must not hide the Idea.
  private refreshAfterSave(): Promise<void> {
    return this.reload(this.ideaId(), true)
  }

  // After an Agent changed the Idea: the forms stay as they are, with what
  // was typed in them.
  private async loadNewVersion(): Promise<void> {
    const ideaId = this.ideaId()
    await this.reload(ideaId)
    if (ideaId !== this.ideaId() || this.loadFailure() !== null) return
    this.messages.show({text: 'The Idea is up to date'})
  }

  protected setRowOpen(row: IdeaRow, open: boolean): void {
    this.openRows.update((openRows) => {
      const rows = new Set(openRows)
      if (open) rows.add(row)
      else rows.delete(row)
      return rows
    })
  }

  // The person comes back from logging in to the form whose save the end of
  // the session interrupted, so that one press saves what they wrote.
  private reopenInterruptedForm(): void {
    const formKey = this.drafts.readInterruptedForm()
    if (formKey === null || !this.forms.ownsForm(formKey)) return
    this.drafts.forgetInterruptedForm()
    const row = this.forms.findRow(formKey)
    if (row !== null) this.setRowOpen(row, true)
    this.forms.open(formKey)
  }

  protected prepareIdeaTypeForm(): void {
    this.ideaTypeForm().reset({ideaType: this.idea()?.ideaType ?? null})
    afterNextRender(
      () =>
        this.ideaTypeChoices()
          .find(({checked}) => checked)
          ?.focus(),
      {injector: this.injector}
    )
  }

  protected readonly rename = async (title: string): Promise<boolean> => {
    const idea = this.idea()
    if (idea === null) return false
    if (title === idea.title) return true
    const result = await this.saveWithResult((shown) =>
      this.ideas.rename(shown, title)
    )
    if (result === 'title-taken') this.takenTitle.set(title)
    if (result !== 'saved') return false
    this.showWithUndo(idea, 'Title changed', () =>
      this.save((renamed) => this.ideas.rename(renamed, idea.title))
    )
    return true
  }

  protected readonly rewriteCoreStatement = async (
    coreStatement: string
  ): Promise<boolean> => {
    const idea = this.idea()
    if (idea === null) return false
    if (coreStatement === idea.coreStatement) return true
    if (!(await this.saveCoreStatement(coreStatement))) return false
    this.showWithUndo(idea, 'Core Statement rewritten', () =>
      this.saveCoreStatement(idea.coreStatement)
    )
    return true
  }

  private async saveCoreStatement(coreStatement: string): Promise<boolean> {
    const rewritten = await this.save((idea) =>
      this.ideas.rewriteCoreStatement(idea, coreStatement)
    )
    // The rewrite turned the open Proposals stale.
    if (rewritten) await this.refreshAfterSave()
    return rewritten
  }

  private async changeIdeaType(ideaType: IdeaType): Promise<boolean> {
    const idea = this.idea()
    if (idea === null) return false
    if (ideaType === idea.ideaType) return true
    if (!(await this.saveIdeaType(ideaType))) return false
    const text = `Idea Type is now ${IDEA_TYPE_LABELS[ideaType]}`
    // An Idea that left the Lifecycle lost its stage, and one that entered it
    // starts as a Spark: neither gets back to where it was.
    if (ideaType === other || idea.ideaType === other) {
      this.messages.show({text})
    } else {
      this.showWithUndo(idea, text, () => this.saveIdeaType(idea.ideaType))
    }
    return true
  }

  private async saveIdeaType(ideaType: IdeaType): Promise<boolean> {
    const retyped = await this.save((idea) =>
      this.ideas.setIdeaType(idea, ideaType)
    )
    // Its open Merge Proposals turned stale.
    if (retyped && ideaType === other) void this.refreshAfterSave()
    return retyped
  }

  protected readonly linkProblem = (problemId: string): Promise<boolean> =>
    this.saveAndOfferUndo(
      (idea) => this.ideas.linkProblem(idea, problemId),
      'Problem linked',
      () => this.save((idea) => this.ideas.unlinkProblem(idea, problemId))
    )

  protected async unlinkProblem(problemId: string): Promise<void> {
    const unlinked = await this.saveAndOfferUndo(
      (idea) => this.ideas.unlinkProblem(idea, problemId),
      'Problem unlinked',
      () => this.save((idea) => this.ideas.linkProblem(idea, problemId))
    )
    if (unlinked) this.problemsPanel()?.focusOpener()
  }

  // Deleting an Idea leaves the version of an unlinked one alone, so a refused
  // Link may name an Idea that is gone: the reload takes it off the offer.
  protected readonly addLink = async (
    link: Pick<AddLink, 'type' | 'linkedIdeaId'>
  ): Promise<boolean> => {
    const before = this.idea()
    const added = await this.save((idea) => this.ideas.addLink(idea, link))
    if (!added) {
      await this.loadOtherIdeas()
      return false
    }
    const after = this.idea()
    const addedLink = after?.links.find(
      ({id}) => before?.links.every((known) => known.id !== id) ?? false
    )
    if (after === null) return true
    if (addedLink === undefined) this.messages.show({text: 'Link added'})
    else {
      this.showWithUndo(after, 'Link added', () =>
        this.save((idea) => this.ideas.removeLink(idea, addedLink.id))
      )
    }
    return true
  }

  private async loadOtherIdeas(): Promise<boolean> {
    try {
      await this.ideas.load()
      return true
    } catch {
      return false
    }
  }

  protected async removeLink({
    id,
    relationship,
    linkedIdea
  }: Link): Promise<void> {
    // Only a Link that starts at this Idea can be added from here again.
    const type = linkTypeSchema.safeParse(relationship)
    const removed = await this.saveAndOfferUndo(
      (idea) => this.ideas.removeLink(idea, id),
      'Link removed',
      type.success
        ? () =>
            this.save((idea) =>
              this.ideas.addLink(idea, {
                type: type.data,
                linkedIdeaId: linkedIdea.id
              })
            )
        : undefined
    )
    if (removed) this.linksPanel()?.focusOpener()
  }

  protected readonly saveFirstStep = (firstStep: string): Promise<boolean> => {
    const previous = this.idea()?.firstStep ?? null
    if (firstStep === previous) return Promise.resolve(true)
    return this.saveAndOfferUndo(
      (idea) => this.ideas.setFirstStep(idea, firstStep),
      'First Step saved',
      () => this.restoreFirstStep(previous)
    )
  }

  protected async clearFirstStep(): Promise<void> {
    const previous = this.idea()?.firstStep ?? null
    const cleared = await this.saveAndOfferUndo(
      (idea) => this.ideas.clearFirstStep(idea),
      'First Step cleared',
      () => this.restoreFirstStep(previous)
    )
    if (cleared) this.firstStepPanel()?.focusOpener()
  }

  private restoreFirstStep(firstStep: string | null): Promise<boolean> {
    return this.save((idea) =>
      firstStep === null
        ? this.ideas.clearFirstStep(idea)
        : this.ideas.setFirstStep(idea, firstStep)
    )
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
    undo: () => Promise<boolean> | boolean,
    wording: Pick<NonNullable<Message['undo']>, 'label' | 'undoneText'> = {}
  ): void {
    this.messages.show({
      text,
      undo: {
        ...wording,
        run: async () => id === this.idea()?.id && (await undo())
      }
    })
  }

  protected openHistory(returnFocusTo: HTMLElement): void {
    this.history()?.open(returnFocusTo)
  }

  protected openRequirement(requirement: StageRequirement): void {
    switch (requirement) {
      case 'problem':
        this.setRowOpen('problems', true)
        this.problemsPanel()?.openForm()
        break
      case 'scale':
        this.setRowOpen('scale', true)
        afterNextRender(() => this.scalePanel()?.focusFirstChoice(), {
          injector: this.injector
        })
        break
      case 'answered-blocking-questions':
        this.setRowOpen('questions', true)
        this.questionsPanel()?.openFirstBlockingAnswer()
        break
      case 'first-step':
        this.setRowOpen('first-step', true)
        this.firstStepPanel()?.openForm()
        break
    }
  }

  protected async delete(idea: Idea): Promise<void> {
    const moreButton = this.moreButton()?.nativeElement
    const confirmed = await this.confirmations.confirm({
      title: `Delete “${idea.title}”?`,
      message: `Its Questions, Assumptions, Notes and History go with it. ${this.nameStaleProposals()}This can’t be undone.`,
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

  // The backend can't take a Question or an Assumption away again, so adding
  // one offers no Undo.
  protected readonly addQuestion = (
    question: Pick<Question, 'text' | 'blocking'>
  ): Promise<boolean> =>
    this.saveAndOfferUndo(
      (idea) => this.ideas.addQuestion(idea, question),
      'Question added'
    )

  protected readonly editQuestion = ({
    id,
    text
  }: Pick<Question, 'id' | 'text'>): Promise<boolean> => {
    const previous = this.findQuestion(id)?.text
    if (text === previous) return Promise.resolve(true)
    return this.saveAndOfferUndo(
      (idea) => this.ideas.editQuestion(idea, id, text),
      'Question reworded',
      previous === undefined
        ? undefined
        : () => this.save((idea) => this.ideas.editQuestion(idea, id, previous))
    )
  }

  protected readonly answerQuestion = ({
    id,
    answer
  }: QuestionAnswer): Promise<boolean> => {
    const previous = this.findQuestion(id)?.answer ?? null
    if (answer === previous) return Promise.resolve(true)
    return this.saveAndOfferUndo(
      (idea) => this.ideas.answerQuestion(idea, id, answer),
      'Answer saved',
      () => this.restoreAnswer(id, previous)
    )
  }

  protected async reopenQuestion(questionId: string): Promise<void> {
    const previous = this.findQuestion(questionId)?.answer ?? null
    await this.saveAndOfferUndo(
      (idea) => this.ideas.reopenQuestion(idea, questionId),
      'Question reopened',
      () => this.restoreAnswer(questionId, previous)
    )
  }

  private restoreAnswer(
    questionId: string,
    answer: string | null
  ): Promise<boolean> {
    return this.save((idea) =>
      answer === null
        ? this.ideas.reopenQuestion(idea, questionId)
        : this.ideas.answerQuestion(idea, questionId, answer)
    )
  }

  protected async setQuestionBlocking({
    id,
    blocking
  }: Pick<Question, 'id' | 'blocking'>): Promise<void> {
    await this.saveAndOfferUndo(
      (idea) => this.ideas.setQuestionBlocking(idea, id, blocking),
      blocking ? 'Question is Blocking' : 'Question is no longer Blocking',
      () =>
        this.save((idea) => this.ideas.setQuestionBlocking(idea, id, !blocking))
    )
  }

  private findQuestion(questionId: string): Question | undefined {
    return this.idea()?.questions.find(({id}) => id === questionId)
  }

  // The backend keeps every Note, so adding one offers no Undo.
  protected readonly addNote = (text: string): Promise<boolean> =>
    this.saveAndOfferUndo(
      (idea) => this.ideas.addNote(idea, text),
      'Note added'
    )

  protected readonly addAssumption = (text: string): Promise<boolean> =>
    this.saveAndOfferUndo(
      (idea) => this.ideas.addAssumption(idea, text),
      'Assumption added'
    )

  protected readonly editAssumption = ({
    id,
    text
  }: Pick<Assumption, 'id' | 'text'>): Promise<boolean> => {
    const previous = this.findAssumption(id)?.text
    if (text === previous) return Promise.resolve(true)
    return this.saveAndOfferUndo(
      (idea) => this.ideas.editAssumption(idea, id, text),
      'Assumption reworded',
      previous === undefined
        ? undefined
        : () =>
            this.save((idea) => this.ideas.editAssumption(idea, id, previous))
    )
  }

  protected readonly setAssumptionState = ({
    assumptionId,
    ...change
  }: Pick<
    SetAssumptionState,
    'assumptionId' | 'state' | 'note'
  >): Promise<boolean> => {
    const previous = this.findAssumption(assumptionId)
    if (
      previous?.state === change.state &&
      previous.note === (change.note ?? null)
    ) {
      return Promise.resolve(true)
    }
    return this.saveAndOfferUndo(
      (idea) => this.ideas.setAssumptionState(idea, assumptionId, change),
      `Assumption is ${ASSUMPTION_STATE_LABELS[change.state]}`,
      previous === undefined
        ? undefined
        : () =>
            this.save((idea) =>
              this.ideas.setAssumptionState(idea, assumptionId, {
                state: previous.state,
                ...(previous.note === null ? {} : {note: previous.note})
              })
            )
    )
  }

  private findAssumption(assumptionId: string): Assumption | undefined {
    return this.idea()?.assumptions.find(({id}) => id === assumptionId)
  }

  protected readonly approveProposal = async ({
    proposalId,
    ...approval
  }: ApproveProposal): Promise<SaveResult> => {
    const before = this.idea()
    const proposal = this.proposals().find(({id}) => id === proposalId)
    const result = await this.decide(proposalId, () =>
      this.proposalsService.approve(proposalId, approval)
    )
    if (
      result === 'saved' &&
      before?.id === this.ideaId() &&
      proposal?.kind === rewrite
    ) {
      this.offerOldCoreStatement(
        before,
        approval.coreStatement ?? proposal.coreStatement
      )
    }
    return result
  }

  private offerOldCoreStatement(before: Idea, approved: string): void {
    const text = 'Proposal approved'
    if (approved === before.coreStatement) {
      this.messages.show({text})
      return
    }
    this.showWithUndo(
      before,
      text,
      () => this.restoreCoreStatement(before.coreStatement),
      {
        label: 'Restore old text',
        undoneText:
          'The old Core Statement is back. The Proposal stays decided.'
      }
    )
  }

  private async restoreCoreStatement(coreStatement: string): Promise<boolean> {
    // The page then still has the version from before the approval, which the
    // backend would refuse.
    if (this.refreshFailed()) await this.refreshAfterSave()
    return !this.refreshFailed() && this.saveCoreStatement(coreStatement)
  }

  protected readonly rejectProposal = async ({
    proposalId,
    ...rejection
  }: RejectProposal): Promise<boolean> => {
    const ideaId = this.ideaId()
    const isRewrite = this.proposals().some(
      ({id, kind}) => id === proposalId && kind === rewrite
    )
    const result = await this.decide(proposalId, () =>
      this.proposalsService.reject(proposalId, rejection)
    )
    if (result === 'saved' && isRewrite && ideaId === this.ideaId()) {
      this.messages.show({text: 'Proposal rejected'})
    }
    return result === 'saved'
  }

  private async decide(
    proposalId: string,
    write: () => Promise<WriteOutcome<Proposal> | TitleTakenOutcome>
  ): Promise<SaveResult> {
    const ideaId = this.ideaId()
    const isMerge = this.proposals().some(
      ({id, kind}) => id === proposalId && kind === merge
    )
    const outcome = await this.attemptWrite(
      write,
      isMerge
        ? undefined
        : () => {
            this.overtakenService.addRefused(proposalId)
          }
    )
    if (outcome === null) {
      if (this.overtakenService.isRefused(proposalId)) {
        await this.showAsOvertaken(proposalId)
      }
      return 'not-saved'
    }
    if (outcome.status === 'title-taken') return 'title-taken'
    this.overtakenService.discardWritten(proposalId)
    this.removeProposal(proposalId)
    await this.refreshAfterSave()
    if (ideaId === this.ideaId()) this.focusHeadingIfFocusIsLost()
    return 'saved'
  }

  private async showAsOvertaken(proposalId: string): Promise<void> {
    const ideaId = this.ideaId()
    this.removeProposal(proposalId)
    await this.reload(ideaId)
    if (ideaId === this.ideaId()) this.focusHeadingIfFocusIsLost()
  }

  private removeProposal(proposalId: string): void {
    this.proposals.update((open) => open.filter(({id}) => id !== proposalId))
  }

  protected readonly useWrittenText = async (
    overtaken: OvertakenProposal
  ): Promise<void> => {
    const {written} = overtaken
    if (written === null) return
    const saved =
      written.form === 'edit'
        ? await this.useAsCoreStatement(written.text)
        : await this.addNote(written.text)
    if (saved) this.closeOvertaken(overtaken)
  }

  private async useAsCoreStatement(text: string): Promise<boolean> {
    if (coreStatementSchema.safeParse(text).success) {
      return this.rewriteCoreStatement(text)
    }
    // Too long to be saved as it is, which the form says and lets correct.
    const formKey = this.coreStatementKey()
    if (this.forms.isOpen(formKey) || this.drafts.read(formKey) !== null) {
      this.messages.show({
        text: 'Save or discard the Core Statement you are writing first'
      })
      return false
    }
    this.drafts.keep(formKey, text)
    this.forms.open(formKey, MORE_BUTTON_ID)
    return true
  }

  protected closeOvertaken(overtaken: OvertakenProposal): void {
    this.overtakenService.close(overtaken)
    this.focusHeadingIfFocusIsLost()
  }

  // What was pressed often leaves with what it decided, and the focus with it.
  // A person who has moved on keeps the focus where it is.
  private focusHeadingIfFocusIsLost(): void {
    afterNextRender(
      () => {
        if (this.document.activeElement === this.document.body) {
          this.heading()?.nativeElement.focus()
        }
      },
      {injector: this.injector}
    )
  }

  private nameStaleProposals(): string {
    if (this.proposalsLoadFailed()) return 'Any open Proposal turns stale. '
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
    this.focusCurrentStage()
    if (after.handOffBrief !== null) this.setRowOpen('hand-off-brief', true)
    const form = chooseBuildingForm(after)
    if (form !== chooseBuildingForm(before)) this.grownForm.set(form)
    return changed
  }

  // Graduating replaces the panel, so the new one has to be there first.
  private focusCurrentStage(): void {
    afterNextRender(
      () => {
        const panel = this.graduationPanel() ?? this.stagePanel()
        panel?.focusCurrentStage()
      },
      {injector: this.injector}
    )
  }

  private async saveAndOfferUndo(
    write: (idea: Idea) => Promise<WriteOutcome<Idea>>,
    text: string,
    undo?: () => Promise<boolean>
  ): Promise<boolean> {
    const idea = this.idea()
    if (idea === null || !(await this.save(write))) return false
    if (undo === undefined) this.messages.show({text})
    else this.showWithUndo(idea, text, undo)
    return true
  }

  private async save(
    write: (idea: Idea) => Promise<WriteOutcome<Idea> | TitleTakenOutcome>
  ): Promise<boolean> {
    return (await this.saveWithResult(write)) === 'saved'
  }

  private async saveWithResult(
    write: (idea: Idea) => Promise<WriteOutcome<Idea> | TitleTakenOutcome>
  ): Promise<SaveResult> {
    // The Idea is read when its turn comes, with the version the write before
    // answered with.
    const outcome = await this.attemptWrite(() => {
      const idea = this.idea()
      if (idea === null) throw new Error('No Idea is shown')
      return write(idea)
    })
    if (outcome === null) return 'not-saved'
    if (outcome.status === 'title-taken') return 'title-taken'
    this.idea.set(outcome.value)
    this.grownForm.set(null)
    return 'saved'
  }

  // Null when nothing was saved, which the page then says where the change
  // was started, or when the person has gone to another Idea, which the answer
  // must not touch.
  private async attemptWrite<T>(
    write: () => Promise<WriteOutcome<T> | TitleTakenOutcome>,
    reportConflict = (shown: Idea, formKey: string | null): void => {
      this.showConflict(shown, formKey)
    }
  ): Promise<{status: 'saved'; value: T} | TitleTakenOutcome | null> {
    const ideaId = this.ideaId()
    const formKey = this.forms.readSendingForm()
    const attempt =
      this.waitingWrites === 0
        ? this.sendWrite(write, formKey, reportConflict)
        : this.lastWrite.then(() =>
            ideaId === this.ideaId()
              ? this.sendWrite(write, formKey, reportConflict)
              : null
          )
    this.waitingWrites++
    this.lastWrite = attempt
      .catch(() => undefined)
      .finally(() => this.waitingWrites--)
    return attempt
  }

  private async sendWrite<T>(
    write: () => Promise<WriteOutcome<T> | TitleTakenOutcome>,
    formKey: string | null,
    reportConflict: (shown: Idea, formKey: string | null) => void
  ): Promise<{status: 'saved'; value: T} | TitleTakenOutcome | null> {
    const shown = this.idea()
    if (shown === null) return null
    this.forms.clearRefusal()
    const stopSayingSaving = this.saySavingWithoutForm(formKey)
    try {
      const outcome = await write()
      if (shown.id !== this.ideaId()) return null
      if (outcome.status !== 'conflict') return outcome
      reportConflict(shown, formKey)
    } catch {
      if (shown.id !== this.ideaId()) return null
      // The login page is on its way: the form waits there for the person.
      if (formKey !== null && this.session.account() === null) {
        this.drafts.keepInterruptedForm(formKey)
      }
      this.forms.showRefusal({kind: 'failed', formKey})
    } finally {
      stopSayingSaving()
    }
    return null
  }

  // A form says on its button that it is saving. A change without a form has
  // only the message for it, once it takes long.
  private saySavingWithoutForm(formKey: string | null): () => void {
    if (formKey !== null) return () => undefined
    const timer = setTimeout(() => {
      this.messages.show({text: SAVING_TEXT})
    }, SAVING_MESSAGE_DELAY)
    return () => {
      clearTimeout(timer)
      if (this.messages.message()?.text === SAVING_TEXT) this.messages.dismiss()
    }
  }

  private showConflict(shown: Idea, formKey: string | null): void {
    const refusal: SaveRefusal = {kind: 'conflict', formKey, changes: []}
    this.forms.showRefusal(refusal)
    void this.ideas
      .get(shown.id)
      .then((changed) => {
        if (this.forms.refusal() !== refusal || changed === null) return
        this.forms.showRefusal({
          ...refusal,
          changes: this.listChanges(shown, changed)
        })
      })
      .catch(() => undefined)
  }

  // Contributions are only ever added, so those after the ones shown are what
  // changed.
  private listChanges(shown: Idea, changed: Idea): string[] {
    const added = changed.contributions
      .slice(shown.contributions.length)
      .reverse()
    const changes = added.slice(0, SHOWN_CHANGES_MAX).map((contribution) => {
      const summary = this.contributionSummary.transform(contribution)
      const shortened =
        summary.length > CHANGE_MAX_LENGTH
          ? `${summary.slice(0, CHANGE_MAX_LENGTH)} …`
          : summary
      return `${contribution.agentName ?? contribution.accountName}: ${shortened}`
    })
    const left = added.length - changes.length
    return left > 0
      ? [
          ...changes,
          `and ${String(left)} more ${left === 1 ? 'change' : 'changes'}`
        ]
      : changes
  }
}

function listRowsToOpen(idea: Idea): ReadonlySet<IdeaRow> {
  // Nothing on a merged original needs anyone: it can't be changed.
  if (isIdeaMergedOriginal(idea)) return new Set()
  const missing = new Set<StageRequirement>(idea.missingRequirements)
  const rows = new Set<IdeaRow>()
  if (idea.handOffBrief !== null) rows.add('hand-off-brief')
  if (missing.has('problem')) rows.add('problems')
  if (missing.has('scale')) rows.add('scale')
  if (missing.has('first-step')) rows.add('first-step')
  // On a Ready or Graduated Idea an open Question no longer holds anything up.
  if (
    idea.stage !== ready &&
    idea.stage !== graduated &&
    idea.questions.some(({answer}) => answer === null)
  ) {
    rows.add('questions')
  }
  return rows
}
