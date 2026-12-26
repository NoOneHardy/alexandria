import {CdkMenu, CdkMenuItem} from '@angular/cdk/menu'
import {DOCUMENT} from '@angular/common'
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
import {ActivatedRoute, Router, RouterLink} from '@angular/router'
import type {AddLink} from '@alexandria/common/add-link-schema'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Assumption} from '@alexandria/common/assumption-schema'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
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
import {OpenFormDirective} from '../../../shared/directives/open-form.directive'
import {MessageService} from '../../../shared/services/message.service'
import type {SaveResult} from '../../../shared/models/save-result'
import type {Message} from '../../../shared/models/message'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {ProblemsService} from '../../../shared/services/problems.service'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import type {IdeaRow} from '../../../shared/models/idea-row'
import type {SaveRefusal} from '../../../shared/models/save-refusal'
import {ContributionLinePipe} from '../../pipes/contribution-line.pipe'
import {ContributionSummaryPipe} from '../../pipes/contribution-summary.pipe'
import {ContributorNamePipe} from '../../pipes/contributor-name.pipe'
import {IdeaRowSummaryPipe} from '../../pipes/idea-row-summary.pipe'
import type {OvertakenProposal} from '../../models/overtaken-proposal'
import {ideaFormsProviders} from '../../services/idea-forms-providers'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {listChangedRows} from '../../services/list-changed-rows'
import {listOwnLinks} from '../../services/list-own-links'
import {OvertakenProposalsService} from '../../services/overtaken-proposals.service'
import type {QuestionAnswer} from '../../models/question-answer'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {MenuTriggerDirective} from '../../../shared/directives/menu-trigger.directive'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import {IdeaVisitsService} from '../../services/idea-visits.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {validateCoreStatement} from '../../../shared/validation/validate-core-statement'
import {validateIdeaTitle} from '../../../shared/validation/validate-idea-title'
import {DraftFormComponent} from '../../../shared/components/draft-form/draft-form.component'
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
import {IdeaRefutedAssumptionsComponent} from '../idea-refuted-assumptions/idea-refuted-assumptions.component'
import {IdeaScaleComponent} from '../idea-scale/idea-scale.component'
import {IdeaStageComponent} from '../idea-stage/idea-stage.component'
import {SaveRefusalComponent} from '../../../shared/components/save-refusal/save-refusal.component'

const {ready, graduated} = lifecycleStageSchema.enum
const stages = lifecycleStageSchema.options
const {other} = ideaTypeSchema.enum
const {merge, 'core-statement-rewrite': rewrite} = proposalKindSchema.enum
const IDEA_TYPE_HINTS: Record<IdeaType, string> = {
  software: 'Something that runs on a computer or phone',
  'physical-product': 'Something you can hold',
  business: 'Something people pay for or join',
  'creative-work': 'Something to look at, read or listen to',
  other: 'Stays outside the Lifecycle'
}
const MORE_BUTTON_ID = 'more-for-idea'
const SHOWN_CHANGES_MAX = 3
const CHANGE_MAX_LENGTH = 140
// How long a change without a form may take before the page says that it is
// being saved.
const SAVING_MESSAGE_DELAY = 400
const UNKNOWN_CHANGE = 'This Idea changed while you had it open'
const SAVING_TEXT = 'Saving …'

@Component({
  selector: 'alx-idea-detail',
  imports: [
    BuildingComponent,
    CdkMenu,
    CdkMenuItem,
    DraftFormComponent,
    FormField,
    FormRoot,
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
    IdeaRefutedAssumptionsComponent,
    IdeaScaleComponent,
    IdeaRowSummaryPipe,
    IdeaStageComponent,
    SaveRefusalComponent,
    MenuTriggerDirective,
    OpenFormDirective,
    PageFocusDirective,
    RouterLink,
    SummaryRowComponent
  ],
  templateUrl: './idea-detail.component.html',
  styleUrl: './idea-detail.component.scss',
  host: {'[class.graduated]': 'hasGraduated()'},
  providers: [
    ideaFormsProviders,
    OvertakenProposalsService,
    ContributionSummaryPipe,
    ContributionLinePipe,
    ContributorNamePipe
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
  private readonly contributionLine = inject(ContributionLinePipe)
  private readonly contributorName = inject(ContributorNamePipe)
  private readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)
  private readonly injector = inject(Injector)
  private readonly document = inject(DOCUMENT)
  readonly ideaId = input.required<string>()
  /** The id of the Problem whose street led here, from `?problem=` in the address. */
  readonly problem = input<string>()
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypeHints = IDEA_TYPE_HINTS
  protected readonly stageLabels = STAGE_LABELS
  protected readonly scaleLabels = SCALE_LABELS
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
  // The rows Agents changed since the last visit, as they were when the Idea was
  // opened: opening it is a visit itself.
  protected readonly newRows = signal<ReadonlySet<IdeaRow>>(new Set())
  protected readonly idea = signal<Idea | null>(null)
  protected readonly proposals = signal<Proposal[]>([])
  private readonly proposalsLoadFailed = signal(false)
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
  private readonly otherIdeasLoaded = signal(false)
  private latestLoadNumber = 0
  // One change at a time: a second one waits, since it needs the version the
  // first one answers with.
  private lastWrite: Promise<unknown> = Promise.resolve()
  private waitingWrites = 0
  protected readonly allProblems = signal<Problem[]>([])
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  private readonly moreButton = viewChild<ElementRef<HTMLButtonElement>>('more')
  private readonly ideaTypeChoices =
    viewChildren<ElementRef<HTMLInputElement>>('ideaTypeChoice')
  protected readonly proposalsPanel = viewChild(IdeaProposalsComponent)
  private readonly assumptionsRow =
    viewChild<SummaryRowComponent>('assumptionsRow')
  private readonly assumptionsPanel = viewChild(IdeaAssumptionsComponent)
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

  protected readonly ownLinks = computed(() => {
    const idea = this.idea()
    return idea === null ? [] : listOwnLinks(idea)
  })

  protected readonly ideaTypeForm = form(
    signal<{ideaType: IdeaType | ''}>({ideaType: ''}),
    {
      submission: {
        action: async (retype) => {
          const {ideaType} = retype().value()
          if (ideaType === '') return
          const formKey = this.ideaTypeKey()
          const changed = await this.forms.sendFrom(formKey, () =>
            this.changeIdeaType(ideaType)
          )
          if (changed) this.forms.close(formKey)
        }
      }
    }
  )

  private readonly savedIdeaType = computed(() => this.idea()?.ideaType ?? '')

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
    this.newRows.set(new Set())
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
        this.openRowOfAddress()
        this.newRows.set(listChangedRows(this.visits.listChangesByAgents(idea)))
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
    this.overtakenService.showOvertaken(proposals)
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

  // The page that led here may name the row it is about, as the Problem does
  // that can't be deleted while this Idea is linked to it.
  private openRowOfAddress(): void {
    const {fragment} = this.route.snapshot
    const row = this.forms.findRow(this.forms.buildKey(fragment ?? ''))
    if (row !== null) this.setRowOpen(row, true)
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

  // An entry leaves with its menu, so the button of the menu gets the focus
  // back.
  protected openForm(formKey: string): void {
    this.forms.open(formKey, MORE_BUTTON_ID)
  }

  protected openIdeaTypeForm(): void {
    this.openForm(this.ideaTypeKey())
    this.ideaTypeForm().reset({ideaType: this.savedIdeaType()})
    afterNextRender(
      () =>
        this.ideaTypeChoices()
          .find(({nativeElement}) => nativeElement.checked)
          ?.nativeElement.focus(),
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
    const unlinked = await this.send(
      () => this.unlinkProblem(problemId),
      () =>
        this.saveAndOfferUndo(
          (idea) => this.ideas.unlinkProblem(idea, problemId),
          'Problem unlinked',
          () => this.save((idea) => this.ideas.linkProblem(idea, problemId))
        )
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

  protected async removeLink(link: Link): Promise<void> {
    const {id, relationship, linkedIdea} = link
    // Only a Link that starts at this Idea can be added from here again.
    const type = linkTypeSchema.safeParse(relationship)
    const removed = await this.send(
      () => this.removeLink(link),
      () =>
        this.saveAndOfferUndo(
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
    const cleared = await this.send(
      () => this.clearFirstStep(),
      () =>
        this.saveAndOfferUndo(
          (idea) => this.ideas.clearFirstStep(idea),
          'First Step cleared',
          () => this.restoreFirstStep(previous)
        )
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
    const movesOn =
      isMovableStage(previousStage) &&
      stages.indexOf(stage) > stages.indexOf(previousStage)
    const nextStageKey = this.forms.buildNextStageKey()
    if (movesOn && this.forms.isWaitingAtButton(nextStageKey)) return
    const moved = await this.send(
      () => this.moveTo(idea, stage),
      () => this.changeStage(() => this.ideas.moveStage(idea, stage)),
      movesOn ? nextStageKey : null
    )
    if (!moved) return
    this.showWithUndo(idea, `Moved to ${STAGE_LABELS[stage]}`, () =>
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
        this.changeStage((idea) => this.ideas.moveStage(idea, stage))
      const stoppedAt = reached
      // The first step is sent again with the whole Undo, a later one goes on
      // from the stage it stopped at.
      const moved = await (stoppedAt === from
        ? move()
        : this.send(() => this.moveStageByStage(stoppedAt, to), move))
      if (!moved) return false
      reached = stage
    }
    return true
  }

  protected async shelve(idea: Idea): Promise<void> {
    const shelved = await this.send(
      () => this.shelve(idea),
      () => this.changeStage(() => this.ideas.shelve(idea))
    )
    if (!shelved) return
    this.showWithUndo(idea, 'Shelved', () =>
      this.changeStage((shelved) => this.ideas.revive(shelved))
    )
  }

  protected async revive(idea: Idea): Promise<void> {
    const revived = await this.send(
      () => this.revive(idea),
      () => this.changeStage(() => this.ideas.revive(idea))
    )
    if (!revived) return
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
    const scaled = await this.send(
      () => this.chooseScale(idea, scale),
      () => this.save(() => this.ideas.setScale(idea, scale))
    )
    if (!scaled) return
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
    undo: () => Promise<boolean>,
    wording: Pick<NonNullable<Message['undo']>, 'label' | 'undoneText'> = {}
  ): void {
    const runUndo = (): Promise<boolean> =>
      this.send(async () => {
        if (await runUndo()) {
          this.messages.show({text: wording.undoneText ?? 'Undone'})
        }
      }, undo)
    this.messages.show({
      text,
      undo: {
        ...wording,
        run: async () => id === this.idea()?.id && (await runUndo())
      }
    })
  }

  protected showAssumptions(): void {
    this.setRowOpen('assumptions', true)
    afterNextRender(
      () => {
        this.assumptionsRow()?.focusTitle()
      },
      {injector: this.injector}
    )
  }

  protected openAssumptionState(assumptionId: string): void {
    this.setRowOpen('assumptions', true)
    afterNextRender(
      () => {
        this.assumptionsPanel()?.openState(assumptionId)
      },
      {injector: this.injector}
    )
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
    if (confirmed) await this.remove(idea)
  }

  private async remove(idea: Idea): Promise<void> {
    const outcome = await this.send(
      () => this.remove(idea),
      () => this.attemptWrite(() => this.ideas.delete(idea))
    )
    if (outcome === null || idea.id !== this.ideaId()) return
    await this.router.navigateByUrl('/ideas')
    // Shown after the page change, which closes any message.
    this.messages.show({text: `“${idea.title}” deleted`})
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
    await this.send(
      () => this.reopenQuestion(questionId),
      () =>
        this.saveAndOfferUndo(
          (idea) => this.ideas.reopenQuestion(idea, questionId),
          'Question reopened',
          () => this.restoreAnswer(questionId, previous)
        )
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

  protected async setQuestionBlocking(
    change: Pick<Question, 'id' | 'blocking'>
  ): Promise<void> {
    const {id, blocking} = change
    await this.send(
      () => this.setQuestionBlocking(change),
      () =>
        this.saveAndOfferUndo(
          (idea) => this.ideas.setQuestionBlocking(idea, id, blocking),
          blocking ? 'Question is Blocking' : 'Question is no longer Blocking',
          () =>
            this.save((idea) =>
              this.ideas.setQuestionBlocking(idea, id, !blocking)
            )
        )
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

  protected readonly approveProposal = async (
    decision: ApproveProposal
  ): Promise<SaveResult> => {
    const {proposalId, ...approval} = decision
    const approvalKey = this.forms.buildApprovalKey(proposalId)
    if (this.forms.isWaitingAtButton(approvalKey)) return 'not-saved'
    const before = this.idea()
    const proposal = this.proposals().find(({id}) => id === proposalId)
    const decide = () =>
      this.decide(proposalId, () =>
        this.proposalsService.approve(proposalId, approval)
      )
    const result = await (proposal?.kind === rewrite &&
    approval.coreStatement === undefined
      ? this.send(() => this.approveProposal(decision), decide, approvalKey)
      : decide())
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
    if (this.refreshFailed()) return false
    return this.send(
      () => this.restoreCoreStatement(coreStatement),
      () => this.saveCoreStatement(coreStatement)
    )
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
    const saved = await this.send(
      () => this.useWrittenText(overtaken),
      () =>
        written.form === 'edit'
          ? this.useAsCoreStatement(written.text)
          : this.addNote(written.text)
    )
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

  // Sends a change that has no form of its own. If it fails, "Try again" does
  // all of it once more. With the key of a button, that button says that the
  // change is on its way, and a failure stands beside it.
  private send<Result>(
    startAgain: () => Promise<unknown>,
    change: () => Promise<Result>,
    buttonKey: string | null = null
  ): Promise<Result> {
    const sent = this.forms.sendFrom(buttonKey, change, () => {
      void startAgain().then(() => {
        this.focusHeadingIfFocusIsLost()
      })
    })
    return buttonKey === null ? sent : this.forms.waitAtButton(buttonKey, sent)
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
    const retry = this.forms.readSendingRetry()
    const sendWrite = () =>
      this.sendWrite(write, formKey, retry, reportConflict)
    const attempt =
      this.waitingWrites === 0
        ? sendWrite()
        : this.lastWrite.then(() =>
            ideaId === this.ideaId() ? sendWrite() : null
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
    retry: (() => void) | null,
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
      if (
        formKey !== null &&
        this.forms.isForm(formKey) &&
        this.session.account() === null
      ) {
        this.drafts.keepInterruptedForm(formKey)
      }
      this.forms.showRefusal({kind: 'failed', formKey, retry})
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
    const refusal: SaveRefusal = {
      kind: 'conflict',
      formKey,
      cause: UNKNOWN_CHANGE,
      changes: []
    }
    this.forms.showRefusal(refusal)
    void this.ideas
      .get(shown.id)
      .then((changed) => {
        if (this.forms.refusal() !== refusal || changed === null) return
        this.forms.showRefusal({
          ...refusal,
          ...this.describeChanges(shown, changed)
        })
      })
      .catch(() => undefined)
  }

  // Contributions are only ever added, so those after the ones shown are what
  // changed.
  private describeChanges(
    shown: Idea,
    changed: Idea
  ): Pick<Extract<SaveRefusal, {kind: 'conflict'}>, 'cause' | 'changes'> {
    const added = changed.contributions
      .slice(shown.contributions.length)
      .reverse()
    const [newest] = added
    if (newest === undefined || added.length > 1) {
      return {cause: UNKNOWN_CHANGE, changes: this.listChanges(added)}
    }
    // The line of a move is too short for a sentence.
    const line = (
      newest.kind === contributionKindSchema.enum['stage-changed']
        ? this.contributionSummary
        : this.contributionLine
    ).transform(newest)
    return {
      cause: `${this.nameContributor(newest)} ${line.charAt(0).toLowerCase()}${line.slice(1)} here while you had the Idea open`,
      changes: []
    }
  }

  private nameContributor(contribution: Contribution): string {
    return (
      contribution.agentName ??
      this.contributorName.transform(contribution, this.session.account())
    )
  }

  private listChanges(added: Contribution[]): string[] {
    const changes = added.slice(0, SHOWN_CHANGES_MAX).map((contribution) => {
      const summary = this.contributionSummary.transform(contribution)
      const shortened =
        summary.length > CHANGE_MAX_LENGTH
          ? `${summary.slice(0, CHANGE_MAX_LENGTH)} …`
          : summary
      return `${this.nameContributor(contribution)}: ${shortened}`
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
