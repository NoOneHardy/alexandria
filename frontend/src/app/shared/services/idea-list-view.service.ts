import {computed, inject, Injectable, linkedSignal, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {NavigationEnd, Router} from '@angular/router'
import {ALL_GROUPS} from './all-groups'
import type {IdeaGroup} from '../models/idea-group'
import type {IdeaGroupChoice} from '../models/idea-group-choice'
import type {IdeaListFilter} from '../models/idea-list-filter'
import {KEEPS_LIST_SCROLL_POSITION} from './keeps-list-scroll-position'

interface GroupChoice {
  shown: IdeaGroupChoice | null
  beforeAll: IdeaGroup['key'] | null
}

/**
 * What the list of Ideas shows: it outlives the list, so that coming back
 * from an Idea finds the group, search, filters and place as they were.
 */
@Injectable({providedIn: 'root'})
export class IdeaListViewService {
  readonly filter = signal<IdeaListFilter>(buildEmptyFilter())
  readonly isSearching = computed(() => this.filter().search.trim() !== '')
  readonly isFiltered = computed(() => {
    const {ideaType, problemId} = this.filter()
    return this.isSearching() || ideaType !== '' || problemId !== ''
  })
  /** Whether all groups at once are offered: a search and the Ideas of one Problem reach over every group. */
  readonly offersAllGroups = computed(
    () => this.isSearching() || this.filter().problemId !== ''
  )
  // Its start shows all of them, and its end the group from before unless
  // another one was chosen meanwhile.
  private readonly groupChoice = linkedSignal<boolean, GroupChoice>({
    source: this.offersAllGroups,
    computation: (offersAllGroups, previous) => {
      const {shown, beforeAll} = previous?.value ?? {
        shown: null,
        beforeAll: null
      }
      if (offersAllGroups) {
        return {
          shown: ALL_GROUPS,
          beforeAll: shown === ALL_GROUPS || shown === null ? beforeAll : shown
        }
      }
      return {shown: shown === ALL_GROUPS ? beforeAll : shown, beforeAll}
    }
  })
  /** Null until a group is chosen: the list then decides which one it shows. */
  readonly shownGroup = computed(() => this.groupChoice().shown)
  /** Keeps the Title of the Problem the list was filtered by, which no Idea names once it is linked to none. */
  readonly namedProblem = signal<{id: string; title: string} | null>(null)
  private readonly router = inject(Router)
  private scrollPosition = 0

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd && !this.isOnPageThatKeepsPosition()) {
        this.scrollPosition = 0
      }
    })
  }

  chooseGroup(group: IdeaGroupChoice): void {
    this.groupChoice.update((choice) => ({...choice, shown: group}))
  }

  /** For someone who comes to the list to see what addresses the Problem. */
  showIdeasOfProblem(problemId: string): void {
    this.filter.set({...buildEmptyFilter(), problemId})
    this.chooseGroup(ALL_GROUPS)
  }

  clearSearchAndFilters(): void {
    this.filter.set(buildEmptyFilter())
  }

  /** How far down the list was scrolled when it was left. */
  rememberScrollPosition(scrollPosition: number): void {
    this.scrollPosition = scrollPosition
  }

  /** Hands it out once, and only if no page but an Idea was opened since. */
  takeScrollPosition(): number {
    const scrollPosition = this.scrollPosition
    this.scrollPosition = 0
    return scrollPosition
  }

  private isOnPageThatKeepsPosition(): boolean {
    let route = this.router.routerState.snapshot.root
    while (route.firstChild) route = route.firstChild
    return route.data[KEEPS_LIST_SCROLL_POSITION] === true
  }
}

function buildEmptyFilter(): IdeaListFilter {
  return {search: '', ideaType: '', problemId: ''}
}
