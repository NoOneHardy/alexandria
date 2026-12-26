import {CdkMenu, CdkMenuItemRadio} from '@angular/cdk/menu'
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
  signal,
  viewChild
} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {form, FormField} from '@angular/forms/signals'
import {NavigationStart, Router, RouterLink} from '@angular/router'
import {buildingFormSchema} from '@alexandria/common/building-form-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {isMergeableIdea} from '@alexandria/common/is-mergeable-idea'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {MenuTriggerDirective} from '../../../shared/directives/menu-trigger.directive'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {ScreenSizeService} from '../../../shared/services/screen-size.service'
import {SheetService} from '../../../shared/services/sheet.service'
import {ALL_GROUPS} from '../../../shared/services/all-groups'
import type {IdeaGroup} from '../../../shared/models/idea-group'
import type {IdeaGroupChoice} from '../../../shared/models/idea-group-choice'
import type {IdeaGroupOption} from '../../models/idea-group-option'
import type {IdeaListState} from '../../models/idea-list-state'
import {FilterIdeasPipe} from '../../pipes/filter-ideas.pipe'
import {GroupIdeasByStagePipe} from '../../pipes/group-ideas-by-stage.pipe'
import {ProblemFilterOptionsPipe} from '../../pipes/problem-filter-options.pipe'
import {ProposalNotesPipe} from '../../pipes/proposal-notes.pipe'
import {IdeaListViewService} from '../../../shared/services/idea-list-view.service'
import {IdeaVisitsService} from '../../services/idea-visits.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import {BUILDING_FORM_LABELS} from '../idea-stage/building-form-labels'
import {IdeaRowComponent} from '../idea-row/idea-row.component'
import {MergeIdeasComponent} from '../merge-ideas/merge-ideas.component'

const ALL_GROUPS_LABEL = 'All groups'

@Component({
  selector: 'alx-idea-list',
  imports: [
    BuildingComponent,
    CdkMenu,
    CdkMenuItemRadio,
    FormField,
    IconComponent,
    IdeaRowComponent,
    MenuTriggerDirective,
    MergeIdeasComponent,
    PageFocusDirective,
    ProblemFilterOptionsPipe,
    RouterLink
  ],
  providers: [FilterIdeasPipe, GroupIdeasByStagePipe, ProposalNotesPipe],
  templateUrl: './idea-list.component.html',
  styleUrl: './idea-list.component.scss'
})
export class IdeaListComponent {
  private readonly ideas = inject(IdeasService)
  private readonly view = inject(IdeaListViewService)
  private readonly visits = inject(IdeaVisitsService)
  private readonly proposals = inject(ProposalsService)
  private readonly sheets = inject(SheetService)
  private readonly proposalNotesPipe = inject(ProposalNotesPipe)
  private readonly filterIdeas = inject(FilterIdeasPipe)
  private readonly groupIdeasByStage = inject(GroupIdeasByStagePipe)
  private readonly document = inject(DOCUMENT)
  private readonly window = this.document.defaultView
  protected readonly onPhone = inject(ScreenSizeService).onPhone
  protected readonly ideaList = this.ideas.ideas
  protected readonly ideasLoading = this.ideas.loading
  protected readonly firstUseGrowth = [
    {
      stage: STAGE_LABELS.spark,
      form: buildingFormSchema.enum.brick,
      state: 'solid'
    },
    {
      stage: STAGE_LABELS.ready,
      form: buildingFormSchema.enum.house,
      state: 'dashed'
    }
  ] as const
  protected readonly buildingFormLabels = BUILDING_FORM_LABELS
  protected readonly skeletonTiles = Array.from({length: 9}, (_, tile) => tile)
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly filterForm = form(this.view.filter)
  protected readonly filter = this.view.filter.asReadonly()
  protected readonly isSearching = this.view.isSearching
  protected readonly isFiltered = this.view.isFiltered
  protected readonly activeFilterCount = computed(() => {
    const {ideaType, problemId} = this.filter()
    return [ideaType, problemId].filter((chosen) => chosen !== '').length
  })
  /** The Problem whose Ideas are shown. */
  protected readonly filteredProblem = computed(() => {
    const {problemId} = this.filter()
    if (problemId === '') return null
    const linked = this.findLinkedProblem(problemId)
    if (linked !== undefined) return linked
    const named = this.view.namedProblem()
    return named?.id === problemId ? named : {id: problemId, title: null}
  })
  protected readonly problemName = computed(() => {
    const title = this.filteredProblem()?.title ?? null
    return title === null ? 'this Problem' : `“${title}”`
  })
  protected readonly onlyFilteredByProblem = computed(() => {
    const {search, ideaType, problemId} = this.filter()
    return problemId !== '' && ideaType === '' && search.trim() === ''
  })
  private readonly filtersOpened = signal(false)
  // On the phone they stay in sight while one narrows the list.
  protected readonly filtersShown = computed(
    () =>
      !this.onPhone() || this.filtersOpened() || this.activeFilterCount() > 0
  )
  protected readonly loadFailed = signal(false)
  protected readonly state = computed((): IdeaListState => {
    if (this.loadFailed()) return 'not-loaded'
    if (this.ideaList().length > 0) return 'loaded'
    return this.ideas.loading() ? 'loading' : 'first-use'
  })
  private readonly matchingGroups = computed(() =>
    this.groupIdeasByStage.transform(
      this.filterIdeas.transform(this.ideaList(), this.filter())
    )
  )
  protected readonly groupOptions = computed((): IdeaGroupOption[] => {
    const groups = this.matchingGroups()
    if (!this.view.offersAllGroups()) return groups
    const everyGroup: IdeaGroupOption = {
      key: ALL_GROUPS,
      label: ALL_GROUPS_LABEL,
      ideas: groups.flatMap(({ideas}) => ideas)
    }
    return [everyGroup, ...groups]
  })
  protected readonly shownGroup = computed((): IdeaGroupOption => {
    const key = this.view.shownGroup() ?? this.findFirstGroupWithIdeas()
    const shown = this.groupOptions().find((option) => option.key === key)
    if (!shown) throw new Error(`There is no group of Ideas named ${key}`)
    return shown
  })
  protected readonly resultSummary = computed(() => {
    const {key, label, ideas} = this.shownGroup()
    const count = String(ideas.length)
    return this.isSearching()
      ? `${count} found in ${key === ALL_GROUPS ? label.toLowerCase() : label}`
      : `${label}: ${count}`
  })
  protected readonly noResultMessage = computed(() => {
    const {key, label} = this.shownGroup()
    if (!this.isFiltered()) return `No Idea in “${label}” right now.`
    return key === ALL_GROUPS
      ? 'No Idea matches the search and filters.'
      : `No Idea in “${label}” matches the search and filters.`
  })
  protected readonly ideaIdsChangedByAgents = computed(
    (): ReadonlySet<string> =>
      new Set(
        this.ideaList()
          .filter((idea) => this.visits.wasChangedByAgents(idea))
          .map(({id}) => id)
      )
  )
  protected readonly merging = signal(false)
  private readonly mergeSelection = linkedSignal<
    Idea[],
    Record<string, boolean>
  >({
    source: () => this.ideaList().filter(isMergeableIdea),
    computation: (mergeableIdeas, previous) =>
      Object.fromEntries(
        mergeableIdeas.map(({id}) => [id, previous?.value[id] ?? false])
      )
  })
  protected readonly mergeSelectionForm = form(this.mergeSelection)
  protected readonly originals = computed(() =>
    this.ideaList().filter(({id}) => this.mergeSelection()[id])
  )
  private readonly mergeButton =
    viewChild<ElementRef<HTMLElement>>('mergeButton')
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading')
  private readonly searchField =
    viewChild<ElementRef<HTMLElement>>('searchField')
  private readonly proposalsFailure =
    viewChild<ElementRef<HTMLElement>>('proposalsFailure')
  private readonly injector = inject(Injector)
  private readonly destroyRef = inject(DestroyRef)
  private readonly openProposals = signal<Proposal[]>([])
  protected readonly openProposalsLoadFailed = signal(false)
  protected readonly openProposalsLoading = signal(false)
  // A Shelved Idea waits for nothing, so its row shows its Core Statement.
  protected readonly proposalNotes = computed(
    (): ReadonlyMap<string, string> => {
      const notes = new Map(
        this.proposalNotesPipe.transform(this.openProposals())
      )
      for (const {id, stage} of this.ideaList()) {
        if (stage === ideaStageSchema.enum.shelved) notes.delete(id)
      }
      return notes
    }
  )

  constructor() {
    effect(() => {
      const linked = this.findLinkedProblem(this.filter().problemId)
      if (linked !== undefined) this.view.namedProblem.set(linked)
    })
    void this.loadIdeas()
    void this.loadOpenProposals()
    this.restoreScrollPosition()
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationStart) {
          this.view.rememberScrollPosition(this.window?.scrollY ?? 0)
        }
      })
  }

  protected chooseGroup(group: IdeaGroupChoice): void {
    this.view.chooseGroup(group)
  }

  protected toggleFilters(): void {
    this.filtersOpened.update((opened) => !opened)
  }

  protected clearFilters(): void {
    this.view.filter.update(({search}) => ({
      search,
      ideaType: '',
      problemId: ''
    }))
    // The button is gone with the last filter.
    this.focusSearch()
  }

  protected clearSearchAndFilters(): void {
    this.view.clearSearchAndFilters()
    // The button is gone with the message it stood in.
    this.focusSearch()
  }

  protected async retryLoading(): Promise<void> {
    await this.loadIdeas()
    this.focusHeading()
  }

  protected async retryLoadingOpenProposals(): Promise<void> {
    if (this.openProposalsLoading()) return
    await this.loadOpenProposals()
    // The button goes with the message it stands in. Whoever went on meanwhile
    // keeps the focus where it is.
    const focusGoes = this.proposalsFailure()?.nativeElement.contains(
      this.document.activeElement
    )
    if (!this.openProposalsLoadFailed() && focusGoes) this.focusHeading()
  }

  protected openCapture(): void {
    void this.sheets.open('capture')
  }

  protected cancelMerge(): void {
    this.merging.set(false)
    this.mergeSelection.update((selection) =>
      Object.fromEntries(Object.keys(selection).map((id) => [id, false]))
    )
    afterNextRender(() => this.mergeButton()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  private findLinkedProblem(
    problemId: string
  ): {id: string; title: string} | undefined {
    const problem = this.ideaList()
      .flatMap(({problems}) => problems)
      .find(({id}) => id === problemId)
    return problem && {id: problem.id, title: problem.title}
  }

  private async loadIdeas(): Promise<void> {
    this.loadFailed.set(false)
    try {
      await this.ideas.load()
      this.visits.forgetAllBut(this.ideaList().map(({id}) => id))
    } catch {
      this.loadFailed.set(true)
    }
  }

  private async loadOpenProposals(): Promise<void> {
    this.openProposalsLoading.set(true)
    try {
      this.openProposals.set(await this.proposals.listOpen())
      this.openProposalsLoadFailed.set(false)
    } catch {
      this.openProposalsLoadFailed.set(true)
    } finally {
      this.openProposalsLoading.set(false)
    }
  }

  private focusSearch(): void {
    afterNextRender(() => this.searchField()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  private focusHeading(): void {
    // The page may have been left while something loaded.
    if (this.destroyRef.destroyed) return
    afterNextRender(() => this.heading()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  private findFirstGroupWithIdeas(): IdeaGroup['key'] {
    const firstGroupWithIdeas = this.groupIdeasByStage
      .transform(this.ideaList())
      .find(({ideas}) => ideas.length > 0)
    return firstGroupWithIdeas?.key ?? lifecycleStageSchema.enum.spark
  }

  private restoreScrollPosition(): void {
    const scrollPosition = this.view.takeScrollPosition()
    if (scrollPosition === 0) return
    // In the read phase, which follows the one that moves the focus to the
    // heading: that focus scrolls back to the top.
    afterNextRender({read: () => this.window?.scrollTo(0, scrollPosition)})
  }
}
