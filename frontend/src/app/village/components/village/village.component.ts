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
import {IdeasService} from '../../../shared/services/ideas.service'
import {listIdeaNeeds} from '../../../shared/services/list-idea-needs'
import {LostFocusService} from '../../../shared/services/lost-focus.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {SheetService} from '../../../shared/services/sheet.service'
import type {VillageState} from '../../models/village-state'
import {supportsWebGl} from '../../scene/supports-web-gl'
import {VillageVisitService} from '../../services/village-visit.service'
import {VillageService} from '../../services/village.service'
import {VillageCardComponent} from '../village-card/village-card.component'
import {VillageSceneComponent} from '../village-scene/village-scene.component'

@Component({
  selector: 'alx-village',
  imports: [
    IconComponent,
    PageFocusDirective,
    RouterLink,
    VillageCardComponent,
    VillageSceneComponent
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
  protected readonly state = computed<VillageState>(() => {
    if (!this.canDraw) return 'no-3d-graphics'
    if (this.loadFailed()) return 'not-loaded'
    const plan = this.plan()
    if (plan === undefined) return 'loading'
    return plan.buildings.length === 0 ? 'first-use' : 'loaded'
  })
  protected readonly selected = computed(() => {
    const plan = this.plan()
    const building = plan?.buildings.find(
      ({ideaId}) => ideaId === this.visit.selected()?.ideaId
    )
    const idea = building && this.ideas().get(building.ideaId)
    return (
      idea && {
        idea,
        neighbourhood: plan?.neighbourhoods.find(
          ({problemId}) => problemId === building.homeProblemId
        ),
        need: this.needs().get(idea.id)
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
      untracked(() => void this.load())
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

  protected closeCard(): void {
    const hadFocus = this.card()?.contains(this.document.activeElement)
    this.visit.selected.set(null)
    if (hadFocus === true) this.lostFocus.moveTo(() => this.findFirstControl())
  }

  // What lies over the Village, such as a sheet or a menu, closes first.
  protected closeCardOnEscape(event: Event): void {
    if (event.defaultPrevented || this.dialog.openDialogs.length > 0) return
    if (this.selected() !== undefined) this.closeCard()
  }

  protected closeGoneNote(): void {
    this.goneTitle.set(null)
    this.lostFocus.moveTo(() => this.findFirstControl())
  }

  private findFirstControl(): HTMLElement | undefined {
    return this.scene()?.getFirstControl()
  }

  // A merged original has no Building either, but it is not deleted: its card
  // only closes.
  private dropSelectionOfGoneBuilding(): void {
    const selected = this.visit.selected()
    if (selected === null || this.selected() !== undefined) return
    if (!this.ideas().has(selected.ideaId)) this.goneTitle.set(selected.title)
    this.visit.selected.set(null)
  }
}
