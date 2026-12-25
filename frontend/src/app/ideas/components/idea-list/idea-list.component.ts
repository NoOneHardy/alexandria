import {
  afterNextRender,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
  signal,
  viewChild
} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {form, FormField} from '@angular/forms/signals'
import {MatButton, MatIconButton} from '@angular/material/button'
import {MatFormField, MatLabel, MatPrefix} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {MatMenu, MatMenuItem, MatMenuTrigger} from '@angular/material/menu'
import {MatOption, MatSelect} from '@angular/material/select'
import {NavigationStart, Router} from '@angular/router'
import {buildingFormSchema} from '@alexandria/common/building-form-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {isMergeableIdea} from '@alexandria/common/is-mergeable-idea'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import {
  type ProposalKind,
  proposalKindSchema
} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {MenuFocusDirective} from '../../../shared/directives/menu-focus.directive'
import {ProposalIdeasPipe} from '../../../shared/pipes/proposal-ideas.pipe'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {SheetService} from '../../../shared/services/sheet.service'
import {ALL_GROUPS} from '../../services/all-groups'
import type {IdeaGroup} from '../../models/idea-group'
import type {IdeaGroupChoice} from '../../models/idea-group-choice'
import type {IdeaGroupOption} from '../../models/idea-group-option'
import type {IdeaListState} from '../../models/idea-list-state'
import {FilterIdeasPipe} from '../../pipes/filter-ideas.pipe'
import {GroupIdeasByStagePipe} from '../../pipes/group-ideas-by-stage.pipe'
import {ProblemFilterOptionsPipe} from '../../pipes/problem-filter-options.pipe'
import {IdeaListViewService} from '../../services/idea-list-view.service'
import {IdeaVisitsService} from '../../services/idea-visits.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import {BUILDING_FORM_LABELS} from '../idea-stage/building-form-labels'
import {IdeaRowComponent} from '../idea-row/idea-row.component'
import {MergeIdeasComponent} from '../merge-ideas/merge-ideas.component'

const ALL_GROUPS_LABEL = 'All groups'
const CORE_STATEMENT_REWRITE = proposalKindSchema.enum['core-statement-rewrite']

@Component({
  selector: 'alx-idea-list',
  imports: [
    BuildingComponent,
    FormField,
    IconComponent,
    IdeaRowComponent,
    MatButton,
    MatFormField,
    MatIconButton,
    MatInput,
    MatLabel,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MenuFocusDirective,
    MatOption,
    MatPrefix,
    MatSelect,
    MergeIdeasComponent,
    PageFocusDirective,
    ProblemFilterOptionsPipe
  ],
  providers: [FilterIdeasPipe, GroupIdeasByStagePipe, ProposalIdeasPipe],
  templateUrl: './idea-list.component.html',
  styleUrl: './idea-list.component.scss'
})
export class IdeaListComponent {
  private readonly ideas = inject(IdeasService)
  private readonly view = inject(IdeaListViewService)
  private readonly visits = inject(IdeaVisitsService)
  private readonly proposals = inject(ProposalsService)
  private readonly sheets = inject(SheetService)
  private readonly proposalIdeas = inject(ProposalIdeasPipe)
  private readonly filterIdeas = inject(FilterIdeasPipe)
  private readonly groupIdeasByStage = inject(GroupIdeasByStagePipe)
  private readonly window = inject(DOCUMENT).defaultView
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
    return [ideaType, problemId].filter((chosen) => chosen !== null).length
  })
  protected readonly filtersOpened = signal(false)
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
    if (!this.isSearching()) return groups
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
  private readonly mergeButton = viewChild('mergeButton', {
    read: MatButton
  })
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading')
  private readonly searchField =
    viewChild<ElementRef<HTMLElement>>('searchField')
  private readonly injector = inject(Injector)
  private readonly openProposals = signal<Proposal[]>([])
  protected readonly openProposalsLoadFailed = signal(false)
  // An Idea in both kinds of Proposal shows its own, as the Core Statement
  // is decided on the Idea itself.
  protected readonly openProposalKinds = computed(
    (): ReadonlyMap<string, ProposalKind> => {
      const kinds = new Map<string, ProposalKind>()
      for (const proposal of this.openProposals()) {
        for (const {id} of this.proposalIdeas.transform(proposal)) {
          if (id !== null && kinds.get(id) !== CORE_STATEMENT_REWRITE) {
            kinds.set(id, proposal.kind)
          }
        }
      }
      return kinds
    }
  )

  constructor() {
    void this.loadIdeas()
    this.proposals.listOpen().then(
      (openProposals) => {
        this.openProposals.set(openProposals)
      },
      () => {
        this.openProposalsLoadFailed.set(true)
      }
    )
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

  protected clearFilters(): void {
    this.view.filter.update(({search}) => ({
      search,
      ideaType: null,
      problemId: null
    }))
  }

  protected clearSearchAndFilters(): void {
    this.view.clearSearchAndFilters()
    // The button is gone with the message it stood in.
    afterNextRender(() => this.searchField()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  protected async retryLoading(): Promise<void> {
    await this.loadIdeas()
    afterNextRender(() => this.heading()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  protected openCapture(): void {
    void this.sheets.open('capture')
  }

  protected cancelMerge(): void {
    this.merging.set(false)
    this.mergeSelection.update((selection) =>
      Object.fromEntries(Object.keys(selection).map((id) => [id, false]))
    )
    afterNextRender(() => this.mergeButton()?.focus(), {
      injector: this.injector
    })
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
