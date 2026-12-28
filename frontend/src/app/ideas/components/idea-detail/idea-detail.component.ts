import {CdkMenu, CdkMenuItem} from '@angular/cdk/menu'
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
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
import type {Assumption} from '@alexandria/common/assumption-schema'
import type {CustomBuildingSet} from '@alexandria/common/custom-building-set-schema'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMergeableIdea} from '@alexandria/common/is-mergeable-idea'
import {isMergedOriginal as isIdeaMergedOriginal} from '@alexandria/common/is-merged-original'
import {linkRelationshipSchema} from '@alexandria/common/link-relationship-schema'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import type {Link} from '@alexandria/common/link-schema'
import {linkTypeSchema} from '@alexandria/common/link-type-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {Question} from '@alexandria/common/question-schema'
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
import {IDEA_TITLE_TAKEN_MESSAGE} from '../../../shared/validation/idea-title-taken-message'
import {OpenFormDirective} from '../../../shared/directives/open-form.directive'
import {MessageService} from '../../../shared/services/message.service'
import {ProblemsService} from '../../../shared/services/problems.service'
import {watchAddedProblems} from '../../../shared/services/watch-added-problems'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import type {IdeaRow} from '../../../shared/models/idea-row'
import {IdeaRowSummaryPipe} from '../../pipes/idea-row-summary.pipe'
import {IdeaActionsService} from '../../services/idea-actions.service'
import {IdeaDecisionsService} from '../../services/idea-decisions.service'
import {ideaFormsProviders} from '../../services/idea-forms-providers'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {buildMergeAddress} from '../../services/build-merge-address'
import {IdeaWritesService} from '../../services/idea-writes.service'
import {joinTitles} from '../../../shared/services/join-titles'
import {listChangedRows} from '../../services/list-changed-rows'
import {listOwnLinks} from '../../services/list-own-links'
import {MergeDraftsService} from '../../services/merge-drafts.service'
import {OvertakenProposalsService} from '../../services/overtaken-proposals.service'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {MenuTriggerDirective} from '../../../shared/directives/menu-trigger.directive'
import {IdeaVisitsService} from '../../services/idea-visits.service'
import {GraduatedMessageService} from '../../services/graduated-message.service'
import type {IdeaPlace} from '../../models/idea-place'
import {findNextStage} from '../../../shared/services/find-next-stage'
import {FROM_VILLAGE} from '../../../shared/services/from-village'
import {IdeasService} from '../../../shared/services/ideas.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {validateCoreStatement} from '../../../shared/validation/validate-core-statement'
import {validateIdeaTitle} from '../../../shared/validation/validate-idea-title'
import {DraftFormComponent} from '../../../shared/components/draft-form/draft-form.component'
import {IdeaAssumptionsComponent} from '../idea-assumptions/idea-assumptions.component'
import {IdeaFirstStepComponent} from '../idea-first-step/idea-first-step.component'
import {LostFocusService} from '../../../shared/services/lost-focus.service'
import {IdeaRefreshFailureComponent} from '../idea-refresh-failure/idea-refresh-failure.component'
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
const {other} = ideaTypeSchema.enum
const IDEA_TYPE_HINTS: Record<IdeaType, string> = {
  software: 'Something that runs on a computer or phone',
  'physical-product': 'Something you can hold',
  business: 'Something people pay for or join',
  'creative-work': 'Something to look at, read or listen to',
  other: 'Stays outside the Lifecycle'
}
const MORE_BUTTON_ID = 'more-for-idea'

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
    IdeaRefreshFailureComponent,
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
    IdeaWritesService,
    IdeaActionsService,
    IdeaDecisionsService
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
  private readonly mergeDrafts = inject(MergeDraftsService)
  private readonly writes = inject(IdeaWritesService)
  private readonly actions = inject(IdeaActionsService)
  private readonly decisions = inject(IdeaDecisionsService)
  protected readonly idea = this.writes.idea
  protected readonly grown = this.writes.grown
  protected readonly refreshFailed = this.writes.refreshFailed
  protected readonly rewriteCoreStatement = this.actions.rewriteCoreStatement
  protected readonly linkProblem = this.actions.linkProblem
  protected readonly saveFirstStep = this.actions.saveFirstStep
  protected readonly answerQuestion = this.actions.answerQuestion
  protected readonly addNote = this.actions.addNote
  protected readonly moveTo = this.actions.moveTo
  protected readonly shelve = this.actions.shelve
  protected readonly chooseScale = this.actions.chooseScale
  protected readonly proposals = this.decisions.proposals
  protected readonly overtakenProposals = this.decisions.overtakenProposals
  protected readonly approveProposal = this.decisions.approveProposal
  protected readonly rejectProposal = this.decisions.rejectProposal
  protected readonly useWrittenText = this.decisions.useWrittenText
  protected readonly closeOvertaken = this.decisions.closeOvertaken
  private readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)
  private readonly injector = inject(Injector)
  private readonly lostFocus = inject(LostFocusService)
  private readonly destroyRef = inject(DestroyRef)
  private readonly graduatedMessage = inject(GraduatedMessageService)
  readonly ideaId = input.required<string>()
  /** The id of the Problem whose street led here, from `?problem=` in the address. */
  readonly problem = input<string>()
  /** The other screen that led here, when it isn't the list. */
  readonly from = input<string>()
  protected readonly fromVillage = FROM_VILLAGE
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
  private readonly proposalsLoadFailed = signal(false)
  protected readonly customBuildingSet = signal<CustomBuildingSet | null>(null)
  protected readonly loadFailure = signal<'gone' | 'failed' | null>(null)
  private readonly otherIdeasLoaded = signal(false)
  private latestLoadNumber = 0
  private readonly loadedProblems = signal<Problem[]>([])
  // Added over this page. A load that started before doesn't know them.
  private readonly addedProblems = signal<Problem[]>([])
  protected readonly allProblems = computed(() => {
    const loaded = this.loadedProblems()
    const missing = this.addedProblems().filter(
      (added) => !loaded.some(({id}) => id === added.id)
    )
    return [...loaded, ...missing].toSorted((problem, other) =>
      problem.title.localeCompare(other.title)
    )
  })
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  private readonly moreButton = viewChild<ElementRef<HTMLButtonElement>>('more')
  private readonly ideaTypeChoices =
    viewChildren<ElementRef<HTMLInputElement>>('ideaTypeChoice')
  protected readonly proposalsPanel = viewChild(IdeaProposalsComponent)
  private readonly briefRow = viewChild<SummaryRowComponent>('briefRow')
  private readonly questionsRow = viewChild<SummaryRowComponent>('questionsRow')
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
  protected readonly mergeable = computed(() => {
    const idea = this.idea()
    return idea !== null && isMergeableIdea(idea)
  })
  /** The unfinished Merges this Idea is part of. */
  protected readonly unfinishedMerges = computed(() => {
    const idea = this.idea()
    if (idea === null || !isMergeableIdea(idea)) return []
    return this.mergeDrafts.listWith(idea.id).map(({mergeId, draft}) => ({
      address: buildMergeAddress(mergeId),
      titles: joinTitles(draft.ideas.map(({title}) => title)),
      from: mergeId === idea.id ? undefined : idea.id
    }))
  })
  // Whether the entry of the menu goes on with a Merge or starts one.
  protected readonly hasOwnMerge = computed(() => {
    const idea = this.idea()
    return idea !== null && this.mergeDrafts.read(idea.id) !== null
  })
  protected readonly hasGraduated = computed(
    () => this.idea()?.stage === graduated
  )
  // What is loose on it, Refuted Assumptions included, then stands beside the
  // link for Graduating.
  protected readonly canGraduate = computed(() => {
    const idea = this.idea()
    return (
      idea !== null &&
      findNextStage(idea) === graduated &&
      idea.missingRequirements.length === 0
    )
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
    this.writes.connect({
      coreStatementOpenerId: MORE_BUTTON_ID,
      refreshAfterSave: () => this.refreshAfterSave(),
      reload: () => this.reload(),
      focusIfLost: () => {
        this.focusHeadingIfFocusIsLost()
      },
      showNewStage: (idea) => {
        this.focusCurrentStage()
        if (idea.handOffBrief !== null) this.setRowOpen('hand-off-brief', true)
      }
    })
    this.reloadWhenLinkedByNewIdea()
    watchAddedProblems(({problem}) => {
      this.addedProblems.update((problems) => [...problems, problem])
    })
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
    this.writes.startOverFor(ideaId)
    this.takenTitle.set(null)
    this.openRows.set(new Set())
    this.newRows.set(new Set())
    this.proposalsLoadFailed.set(false)
    this.decisions.startOver()
    this.customBuildingSet.set(null)
    this.loadFailure.set(null)
  }

  // Loads can answer out of order, so only the newest one is shown, and one
  // that was read before the latest save leaves the saved Idea alone.
  protected async reload(
    ideaId = this.ideaId(),
    afterSave = false
  ): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    this.forms.clearRefusal()
    this.writes.reportRefresh(true)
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
        this.openPlaceOfAddress()
        this.newRows.set(listChangedRows(this.visits.listChangesByAgents(idea)))
        this.reopenInterruptedForm()
      }
      this.writes.showRead(idea)
      this.visits.rememberVisit(idea.id)
      this.loadedProblems.set(problems)
      this.showProposals(proposals)
      this.customBuildingSet.set(customBuildingSet)
      this.otherIdeasLoaded.set(otherIdeasLoaded)
      this.loadFailure.set(null)
    } catch {
      if (loadNumber !== this.latestLoadNumber) return
      if (afterSave) this.writes.reportRefresh(false)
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
    this.decisions.showProposals(proposals)
  }

  private showAsGone(): void {
    this.writes.hideIdea()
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

  // The page that led here may name the place it is about, as the Problem does
  // that can't be deleted while this Idea is linked to it.
  private openPlaceOfAddress(): void {
    const {fragment} = this.route.snapshot
    const row = this.forms.findRow(this.forms.buildKey(fragment ?? ''))
    if (row !== null) this.leadTo(row)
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
    const formKey = this.forms.takeInterruptedForm()
    if (formKey === null) return
    const row = this.forms.findRow(formKey)
    if (row !== null) this.setRowOpen(row, true)
    this.forms.open(formKey)
  }

  // An entry leaves with its menu, so the button of the menu gets the focus
  // back.
  protected openForm(formKey: string): void {
    this.forms.open(formKey, MORE_BUTTON_ID)
  }

  protected openMerge(): void {
    void this.router.navigate(['/ideas', this.ideaId(), 'merge'])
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
    const result = await this.writes.saveWithResult((shown) =>
      this.ideas.rename(shown, title)
    )
    if (result === 'title-taken') this.takenTitle.set(title)
    if (result !== 'saved') return false
    this.writes.showWithUndo(idea, 'Title changed', () =>
      this.writes.save((renamed) => this.ideas.rename(renamed, idea.title))
    )
    return true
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
      this.writes.showWithUndo(idea, text, () =>
        this.saveIdeaType(idea.ideaType)
      )
    }
    return true
  }

  private async saveIdeaType(ideaType: IdeaType): Promise<boolean> {
    const retyped = await this.writes.save((idea) =>
      this.ideas.setIdeaType(idea, ideaType)
    )
    // Its open Merge Proposals turned stale.
    if (retyped && ideaType === other) void this.refreshAfterSave()
    return retyped
  }

  protected async unlinkProblem(problemId: string): Promise<void> {
    const unlinked = await this.writes.send(
      () => this.unlinkProblem(problemId),
      () =>
        this.writes.saveAndOfferUndo(
          (idea) => this.ideas.unlinkProblem(idea, problemId),
          'Problem unlinked',
          () =>
            this.writes.save((idea) => this.ideas.linkProblem(idea, problemId))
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
    const added = await this.writes.save((idea) =>
      this.ideas.addLink(idea, link)
    )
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
      this.writes.showWithUndo(after, 'Link added', () =>
        this.writes.save((idea) => this.ideas.removeLink(idea, addedLink.id))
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
    const removed = await this.writes.send(
      () => this.removeLink(link),
      () =>
        this.writes.saveAndOfferUndo(
          (idea) => this.ideas.removeLink(idea, id),
          'Link removed',
          type.success
            ? () =>
                this.writes.save((idea) =>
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

  protected async clearFirstStep(): Promise<void> {
    const previous = this.idea()?.firstStep ?? null
    const cleared = await this.writes.send(
      () => this.clearFirstStep(),
      () =>
        this.writes.saveAndOfferUndo(
          (idea) => this.ideas.clearFirstStep(idea),
          'First Step cleared',
          () => this.actions.restoreFirstStep(previous)
        )
    )
    if (cleared) this.firstStepPanel()?.focusOpener()
  }

  protected readonly graduate = async (link: string): Promise<boolean> => {
    const ideaId = this.ideaId()
    if (!(await this.actions.graduate(link))) return false
    void this.graduatedMessage.show(() => {
      const idea = this.idea()
      return this.destroyRef.destroyed || idea?.id !== ideaId ? null : idea
    })
    return true
  }

  protected async revive(idea: Idea): Promise<void> {
    const revived = await this.writes.send(
      () => this.revive(idea),
      () => this.writes.changeStage(() => this.ideas.revive(idea))
    )
    if (!revived) return
    this.writes.showWithUndo(
      idea,
      idea.shelvedFrom === null
        ? 'Revived'
        : `Revived to ${STAGE_LABELS[idea.shelvedFrom]}`,
      () => this.writes.changeStage((revived) => this.ideas.shelve(revived))
    )
  }

  // Opens the place and moves the focus there.
  protected leadTo(place: IdeaPlace): void {
    if (place !== 'proposal') this.setRowOpen(place, true)
    afterNextRender(
      () => {
        switch (place) {
          case 'proposal':
            this.proposalsPanel()?.focusFirst()
            break
          case 'questions':
            this.questionsRow()?.focusTitle()
            break
          case 'assumptions':
            this.assumptionsRow()?.focusTitle()
            break
          case 'hand-off-brief':
            // It may be longer than the window.
            this.briefRow()?.focusTitle('start')
            break
        }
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
    const outcome = await this.writes.send(
      () => this.remove(idea),
      () => this.writes.attemptWrite(() => this.ideas.delete(idea))
    )
    if (outcome === null || idea.id !== this.ideaId()) return
    await this.router.navigateByUrl('/ideas')
    // Shown after the page change, which closes any message.
    this.messages.show({text: `“${idea.title}” deleted`})
  }

  protected async confirmBuildingSetRemoval(): Promise<void> {
    const moreButton = this.moreButton()?.nativeElement
    const confirmed = await this.confirmations.confirm({
      title: 'Remove the Custom Building Set?',
      message:
        'Its building models are deleted, and the Idea goes back to the default forms. This can’t be undone.',
      confirmLabel: 'Remove for good',
      cancelLabel: 'Keep it',
      deletes: true,
      ...(moreButton === undefined ? {} : {returnFocusTo: moreButton})
    })
    if (confirmed) await this.removeBuildingSet()
  }

  private async removeBuildingSet(): Promise<void> {
    const removed = await this.writes.send(
      () => this.removeBuildingSet(),
      () =>
        this.writes.saveAndOfferUndo(
          (idea) => this.ideas.removeBuildingSet(idea),
          'Custom Building Set removed'
        )
    )
    if (!removed) return
    this.customBuildingSet.set(null)
    // A load from before the removal would show the set again.
    void this.refreshAfterSave()
  }

  // The backend can't take a Question or an Assumption away again, so adding
  // one offers no Undo.
  protected readonly addQuestion = (
    question: Pick<Question, 'text' | 'blocking'>
  ): Promise<boolean> =>
    this.writes.saveAndOfferUndo(
      (idea) => this.ideas.addQuestion(idea, question),
      'Question added'
    )

  protected readonly editQuestion = ({
    id,
    text
  }: Pick<Question, 'id' | 'text'>): Promise<boolean> => {
    const previous = this.actions.findQuestion(id)?.text
    if (text === previous) return Promise.resolve(true)
    return this.writes.saveAndOfferUndo(
      (idea) => this.ideas.editQuestion(idea, id, text),
      'Question reworded',
      previous === undefined
        ? undefined
        : () =>
            this.writes.save((idea) =>
              this.ideas.editQuestion(idea, id, previous)
            )
    )
  }

  protected async reopenQuestion(questionId: string): Promise<void> {
    const previous = this.actions.findQuestion(questionId)?.answer ?? null
    await this.writes.send(
      () => this.reopenQuestion(questionId),
      () =>
        this.writes.saveAndOfferUndo(
          (idea) => this.ideas.reopenQuestion(idea, questionId),
          'Question reopened',
          () => this.actions.restoreAnswer(questionId, previous)
        )
    )
  }

  protected async setQuestionBlocking(
    change: Pick<Question, 'id' | 'blocking'>
  ): Promise<void> {
    const {id, blocking} = change
    await this.writes.send(
      () => this.setQuestionBlocking(change),
      () =>
        this.writes.saveAndOfferUndo(
          (idea) => this.ideas.setQuestionBlocking(idea, id, blocking),
          blocking ? 'Question is Blocking' : 'Question is no longer Blocking',
          () =>
            this.writes.save((idea) =>
              this.ideas.setQuestionBlocking(idea, id, !blocking)
            )
        )
    )
  }

  protected readonly addAssumption = (text: string): Promise<boolean> =>
    this.writes.saveAndOfferUndo(
      (idea) => this.ideas.addAssumption(idea, text),
      'Assumption added'
    )

  protected readonly editAssumption = ({
    id,
    text
  }: Pick<Assumption, 'id' | 'text'>): Promise<boolean> => {
    const previous = this.findAssumption(id)?.text
    if (text === previous) return Promise.resolve(true)
    return this.writes.saveAndOfferUndo(
      (idea) => this.ideas.editAssumption(idea, id, text),
      'Assumption reworded',
      previous === undefined
        ? undefined
        : () =>
            this.writes.save((idea) =>
              this.ideas.editAssumption(idea, id, previous)
            )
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
    return this.writes.saveAndOfferUndo(
      (idea) => this.ideas.setAssumptionState(idea, assumptionId, change),
      `Assumption is ${ASSUMPTION_STATE_LABELS[change.state]}`,
      previous === undefined
        ? undefined
        : () =>
            this.writes.save((idea) =>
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

  private focusHeadingIfFocusIsLost(): void {
    this.lostFocus.moveTo(() => this.heading()?.nativeElement)
  }

  private nameStaleProposals(): string {
    if (this.proposalsLoadFailed()) return 'Any open Proposal turns stale. '
    const count = this.proposals().length
    if (count === 0) return ''
    return count === 1
      ? 'Its open Proposal turns stale. '
      : `Its ${count.toString()} open Proposals turn stale. `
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
