import {CdkMenu, CdkMenuItemRadio} from '@angular/cdk/menu'
import {NgTemplateOutlet} from '@angular/common'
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
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {form, FormField} from '@angular/forms/signals'
import {NavigationStart, Router, RouterLink} from '@angular/router'
import {buildingFormSchema} from '@alexandria/common/building-form-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {MenuTriggerDirective} from '../../../shared/directives/menu-trigger.directive'
import {ScreenSizeService} from '../../../shared/services/screen-size.service'
import {SheetService} from '../../../shared/services/sheet.service'
import {ALL_GROUPS} from '../../../shared/services/all-groups'
import type {GrowthStep} from '../../models/growth-step'
import type {IdeaGroupChoice} from '../../../shared/models/idea-group-choice'
import type {IdeaGroupOption} from '../../models/idea-group-option'
import type {IdeaListEntry} from '../../models/idea-list-entry'
import type {IdeaListState} from '../../models/idea-list-state'
import {FilterIdeasPipe} from '../../pipes/filter-ideas.pipe'
import {GroupIdeasByStagePipe} from '../../pipes/group-ideas-by-stage.pipe'
import {ProblemFilterOptionsPipe} from '../../pipes/problem-filter-options.pipe'
import {IdeaListViewService} from '../../../shared/services/idea-list-view.service'
import {IdeaVisitsService} from '../../services/idea-visits.service'
import {NEEDS_YOU_GROUP} from '../../../shared/services/needs-you-group'
import {NeedsYouService} from '../../services/needs-you.service'
import {LostFocusService} from '../../../shared/services/lost-focus.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import {IdeaGrowthComponent} from '../idea-growth/idea-growth.component'
import {IdeaRowComponent} from '../idea-row/idea-row.component'
import {NeedsYouCardComponent} from '../needs-you-card/needs-you-card.component'

const {brick, house} = buildingFormSchema.enum
const ALL_GROUPS_LABEL = 'All groups'
const NEEDS_YOU_LABEL = 'Needs you'

@Component({
  selector: 'alx-idea-list',
  imports: [
    CdkMenu,
    CdkMenuItemRadio,
    FormField,
    IconComponent,
    IdeaGrowthComponent,
    IdeaRowComponent,
    MenuTriggerDirective,
    NeedsYouCardComponent,
    NgTemplateOutlet,
    PageFocusDirective,
    ProblemFilterOptionsPipe,
    RouterLink
  ],
  providers: [FilterIdeasPipe, GroupIdeasByStagePipe],
  templateUrl: './idea-list.component.html',
  styleUrl: './idea-list.component.scss'
})
export class IdeaListComponent {
  private readonly ideas = inject(IdeasService)
  private readonly view = inject(IdeaListViewService)
  private readonly visits = inject(IdeaVisitsService)
  protected readonly needsYou = inject(NeedsYouService)
  private readonly sheets = inject(SheetService)
  private readonly filterIdeas = inject(FilterIdeasPipe)
  private readonly groupIdeasByStage = inject(GroupIdeasByStagePipe)
  private readonly document = inject(DOCUMENT)
  private readonly window = this.document.defaultView
  protected readonly onPhone = inject(ScreenSizeService).onPhone
  protected readonly ideaList = this.ideas.ideas
  protected readonly ideasLoading = this.ideas.loading
  protected readonly firstUseSteps: {now: GrowthStep; next: GrowthStep} = {
    now: {stage: STAGE_LABELS.spark, forms: [brick], state: 'solid'},
    next: {stage: STAGE_LABELS.ready, forms: [house], state: 'dashed'}
  }
  protected readonly needsYouGroup = NEEDS_YOU_GROUP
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
    if (!this.needsYou.opened()) return 'loading'
    if (this.ideaList().length > 0) return 'loaded'
    return this.ideas.loading() ? 'loading' : 'first-use'
  })
  private readonly matchingIdeas = computed(() =>
    this.filterIdeas.transform(this.ideaList(), this.filter())
  )
  protected readonly groupOptions = computed((): IdeaGroupOption[] => {
    const groups = this.groupIdeasByStage
      .transform(this.matchingIdeas())
      .map(({ideas, ...group}) => ({
        ...group,
        entries: ideas.map((idea) => this.buildEntry(idea))
      }))
    const needsYou: IdeaGroupOption = {
      key: NEEDS_YOU_GROUP,
      label: NEEDS_YOU_LABEL,
      entries: this.listMatchingNeeds()
    }
    if (!this.view.offersAllGroups()) return [needsYou, ...groups]
    const everyGroup: IdeaGroupOption = {
      key: ALL_GROUPS,
      label: ALL_GROUPS_LABEL,
      entries: groups.flatMap(({entries}) => entries)
    }
    return [everyGroup, needsYou, ...groups]
  })
  protected readonly shownGroup = computed((): IdeaGroupOption => {
    const key = this.view.shownGroup()
    const shown = this.groupOptions().find((option) => option.key === key)
    if (!shown) throw new Error(`There is no group of Ideas named ${key}`)
    return shown
  })
  protected readonly resultSummary = computed(() => {
    const {key, label, entries} = this.shownGroup()
    const count = String(entries.length)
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
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading')
  // Its title is the heading of the page while it is shown.
  private readonly card = viewChild(NeedsYouCardComponent)
  private readonly searchField =
    viewChild<ElementRef<HTMLElement>>('searchField')
  private readonly proposalsFailure =
    viewChild<ElementRef<HTMLElement>>('proposalsFailure')
  private readonly injector = inject(Injector)
  private readonly lostFocus = inject(LostFocusService)
  private readonly destroyRef = inject(DestroyRef)

  constructor() {
    effect(() => {
      const linked = this.findLinkedProblem(this.filter().problemId)
      if (linked !== undefined) this.view.namedProblem.set(linked)
    })
    this.showGroupOfFirstIdea()
    this.keepFocusWhenCardLeaves()
    void this.restoreScrollPosition(this.loadIdeas())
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
    if (this.needsYou.proposalsLoading()) return
    const loaded = await this.needsYou.loadProposals()
    // The button goes with the message it stands in. Whoever went on meanwhile
    // keeps the focus where it is.
    const focusGoes = this.proposalsFailure()?.nativeElement.contains(
      this.document.activeElement
    )
    if (loaded && focusGoes) this.focusHeading()
  }

  protected openCapture(): void {
    void this.sheets.open('capture')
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
      await this.needsYou.open()
      this.visits.forgetAllBut(this.ideaList().map(({id}) => id))
    } catch {
      this.loadFailed.set(true)
    }
  }

  // Whoever captures their first Idea finds it in the list, not an empty
  // "Needs you".
  private showGroupOfFirstIdea(): void {
    let previousState = this.state()
    effect(() => {
      const state = this.state()
      if (previousState === 'first-use' && state === 'loaded') {
        const group = this.groupIdeasByStage
          .transform(untracked(this.ideaList))
          .find(({ideas}) => ideas.length > 0)
        if (group !== undefined) this.view.chooseGroup(group.key)
      }
      previousState = state
    })
  }

  // The last decision takes the card along, and the focus with it.
  private keepFocusWhenCardLeaves(): void {
    let wasShown = this.needsYou.lead() !== null
    effect(() => {
      const isShown = this.needsYou.lead() !== null
      if (wasShown && !isShown) {
        this.lostFocus.moveTo(() => this.heading()?.nativeElement)
      }
      wasShown = isShown
    })
  }

  private buildEntry(idea: Idea): IdeaListEntry {
    return {
      key: idea.id,
      idea,
      need: this.needsYou.needs().get(idea.id) ?? null
    }
  }

  // A Merge stays while one of its Ideas matches.
  private listMatchingNeeds(): IdeaListEntry[] {
    const matchingIdeas = new Map(
      this.matchingIdeas().map((idea) => [idea.id, idea])
    )
    return this.needsYou.entries().flatMap(({key, ideaIds, need}) => {
      const [idea] = ideaIds.flatMap((id) => matchingIdeas.get(id) ?? [])
      return idea === undefined ? [] : [{key, idea, need}]
    })
  }

  private focusSearch(): void {
    afterNextRender(() => this.searchField()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  private focusHeading(): void {
    // The page may have been left while something loaded.
    if (this.destroyRef.destroyed) return
    afterNextRender(
      () => {
        const heading = this.heading()
        if (heading === undefined) this.card()?.focusTitle()
        else heading.nativeElement.focus()
      },
      {injector: this.injector}
    )
  }

  private async restoreScrollPosition(opened: Promise<void>): Promise<void> {
    const scrollPosition = this.view.takeScrollPosition()
    if (scrollPosition === 0) return
    // In the read phase, which follows the one that moves the focus to the
    // heading: that focus scrolls back to the top.
    const scrollBack = (): void => {
      afterNextRender(
        {read: () => this.window?.scrollTo(0, scrollPosition)},
        {injector: this.injector}
      )
    }
    scrollBack()
    await opened
    // The card takes the place of its placeholder, which is less high.
    if (!this.destroyRef.destroyed && !this.view.isFiltered()) scrollBack()
  }
}
