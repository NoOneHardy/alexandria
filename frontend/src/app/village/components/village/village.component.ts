import {Dialog} from '@angular/cdk/dialog'
import {
  Component,
  DOCUMENT,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {RouterLink} from '@angular/router'
import type {Building} from '@alexandria/common/building-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {createOpenProposalsLoader} from '../../../shared/services/create-open-proposals-loader'
import type {IdeaNeed} from '../../../shared/models/idea-need'
import {IdeasService} from '../../../shared/services/ideas.service'
import {listIdeaNeeds} from '../../../shared/services/list-idea-needs'
import {LostFocusService} from '../../../shared/services/lost-focus.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {SheetService} from '../../../shared/services/sheet.service'
import type {VillageDay} from '../../models/village-day'
import type {VillageState} from '../../models/village-state'
import {supportsWebGl} from '../../scene/supports-web-gl'
import {createVillageTimeline} from '../../services/create-village-timeline'
import {findPastDay} from '../../services/find-past-day'
import {showVillageOn} from '../../services/show-village-on'
import {VillageVisitService} from '../../services/village-visit.service'
import {VillageService} from '../../services/village.service'
import {VillageCardComponent} from '../village-card/village-card.component'
import {VillageSceneComponent} from '../village-scene/village-scene.component'
import {VillageTimelineComponent} from '../village-timeline/village-timeline.component'

@Component({
  selector: 'alx-village',
  imports: [
    IconComponent,
    PageFocusDirective,
    RouterLink,
    VillageCardComponent,
    VillageSceneComponent,
    VillageTimelineComponent
  ],
  templateUrl: './village.component.html',
  styleUrl: './village.component.scss',
  host: {
    // The shell gives a screen with this class everything below the header.
    class: 'alx-fills-screen',
    '(document:keydown.escape)': 'closeCardOnEscape($event)'
  }
})
export class VillageComponent {
  private readonly villageService = inject(VillageService)
  protected readonly proposals = createOpenProposalsLoader(
    inject(ProposalsService)
  )
  private readonly ideasService = inject(IdeasService)
  private readonly visit = inject(VillageVisitService)
  private readonly sheets = inject(SheetService)
  private readonly dialog = inject(Dialog)
  private readonly lostFocus = inject(LostFocusService)
  private readonly document = inject(DOCUMENT)
  private readonly canDraw = supportsWebGl(this.document)
  private readonly scene = viewChild(VillageSceneComponent)
  private readonly cardElement = viewChild<
    VillageCardComponent,
    ElementRef<HTMLElement>
  >(VillageCardComponent, {read: ElementRef})
  protected readonly card = computed(() => this.cardElement()?.nativeElement)
  private readonly noteElement = viewChild<ElementRef<HTMLElement>>('note')
  protected readonly note = computed(() => this.noteElement()?.nativeElement)
  private readonly timelineElement = viewChild<
    VillageTimelineComponent,
    ElementRef<HTMLElement>
  >(VillageTimelineComponent, {read: ElementRef})
  protected readonly timelineBar = computed(
    () => this.timelineElement()?.nativeElement
  )
  protected readonly plan = signal<VillagePlan | undefined>(undefined)
  private readonly loadedAt = signal(Date.now())
  private readonly loadFailed = signal(false)
  private latestLoadNumber = 0
  /** The Title of an Idea that was deleted while its Building was selected. */
  protected readonly goneTitle = signal<string | null>(null)
  protected readonly ideas = computed(
    () => new Map(this.ideasService.ideas().map((idea) => [idea.id, idea]))
  )
  protected readonly needs = computed(() =>
    listIdeaNeeds(
      this.ideasService.ideas(),
      this.proposals.openProposals(),
      this.loadedAt()
    )
  )
  protected readonly timeline = computed(() =>
    createVillageTimeline(
      {buildings: this.plan()?.buildings ?? []},
      this.ideas(),
      new Date(this.loadedAt())
    )
  )
  protected readonly day = this.visit.day
  // Nothing is built anew for a day on which nothing changed.
  private readonly lastChangedDay = computed(() => {
    const day = this.day()
    if (day === null) return null
    return this.timeline()?.changedDays.findLast((changed) => changed <= day)
  })
  protected readonly shown = computed<VillageDay | undefined>(() => {
    const plan = this.plan()
    if (plan === undefined) return undefined
    const day = this.lastChangedDay() ?? null
    return day === null
      ? {plan, ideas: this.ideas()}
      : showVillageOn(day, plan, this.ideas())
  })
  // Only today can an Idea need the person.
  protected readonly shownNeeds = computed(() =>
    this.day() === null ? this.needs() : new Map<string, IdeaNeed>()
  )
  protected readonly showsPin = computed(
    () =>
      this.plan()?.buildings.some(({ideaId}) =>
        this.shownNeeds().has(ideaId)
      ) === true
  )
  protected readonly state = computed<VillageState>(() => {
    if (!this.canDraw) return 'no-3d-graphics'
    if (this.loadFailed()) return 'not-loaded'
    const plan = this.plan()
    if (plan === undefined) return 'loading'
    return plan.buildings.length === 0 ? 'first-use' : 'loaded'
  })
  protected readonly selected = computed(() => {
    const shown = this.shown()
    const building = shown?.plan.buildings.find(
      ({ideaId}) => ideaId === this.visit.selected()?.ideaId
    )
    const idea = building && this.ideas().get(building.ideaId)
    return (
      idea && {
        idea,
        ideaThen:
          this.day() === null ? undefined : shown?.ideas.get(building.ideaId),
        neighbourhood: shown?.plan.neighbourhoods.find(
          ({problemId}) => problemId === building.homeProblemId
        ),
        need: this.shownNeeds().get(idea.id)
      }
    )
  })

  constructor() {
    if (this.canDraw) void this.load()
    const {lastCapturedId} = this.ideasService
    const capturedBefore = lastCapturedId()
    // An Idea captured over the Village stands there at once.
    effect(() => {
      if (lastCapturedId() === capturedBefore || !this.canDraw) return
      untracked(() => {
        this.day.set(null)
        void this.load()
      })
    })
  }

  protected openCapture(): void {
    void this.sheets.open('capture')
  }

  protected async load(): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    this.loadFailed.set(false)
    // The Village doesn't wait for them: they only add pins.
    void this.proposals.load()
    const plan = await this.readPlanAndIdeas()
    if (loadNumber !== this.latestLoadNumber) return
    if (plan === null) {
      this.loadFailed.set(true)
      return
    }
    this.loadedAt.set(Date.now())
    // The Ideas are read beside the plan, so an Agent can save one in between.
    // Its Building appears with the next load.
    this.plan.set({
      ...plan,
      buildings: plan.buildings.filter(({ideaId}) => this.ideas().has(ideaId))
    })
    this.keepDayOnTimeline()
    this.dropSelectionOfGoneBuilding()
  }

  private async readPlanAndIdeas(): Promise<VillagePlan | null> {
    try {
      const [plan] = await Promise.all([
        this.villageService.readPlan(),
        this.ideasService.load()
      ])
      return plan
    } catch {
      return null
    }
  }

  protected async retryProposals(): Promise<void> {
    if (this.proposals.loading()) return
    await this.proposals.load()
    this.lostFocus.moveTo(() => this.findFirstControl())
  }

  protected select({ideaId, title}: Building): void {
    this.goneTitle.set(null)
    this.visit.selected.set({ideaId, title})
  }

  // A selected Building that does not stand yet has no card to close.
  protected closeCard(): void {
    if (this.selected() === undefined) return
    const hadFocus = this.card()?.contains(this.document.activeElement)
    this.visit.selected.set(null)
    if (hadFocus === true) this.lostFocus.moveTo(() => this.findFirstControl())
  }

  // What lies over the Village, such as a sheet or a menu, closes first.
  protected closeCardOnEscape(event: Event): void {
    if (event.defaultPrevented || this.dialog.openDialogs.length > 0) return
    this.closeCard()
  }

  protected closeGoneNote(): void {
    this.goneTitle.set(null)
    this.lostFocus.moveTo(() => this.findFirstControl())
  }

  private findFirstControl(): HTMLElement | undefined {
    return this.scene()?.getFirstControl()
  }

  // The first Idea may be gone since the last visit, or the day over.
  private keepDayOnTimeline(): void {
    const day = this.day()
    const timeline = this.timeline()
    if (day === null) return
    this.day.set(timeline === null ? null : findPastDay(day, timeline))
  }

  // A merged original has no Building either, but it is not deleted: its card
  // only closes.
  private dropSelectionOfGoneBuilding(): void {
    const selected = this.visit.selected()
    const {ideaId: selectedId} = selected ?? {}
    if (
      selected === null ||
      this.plan()?.buildings.some(({ideaId}) => ideaId === selectedId) === true
    ) {
      return
    }
    if (!this.ideas().has(selected.ideaId)) this.goneTitle.set(selected.title)
    this.visit.selected.set(null)
  }
}
