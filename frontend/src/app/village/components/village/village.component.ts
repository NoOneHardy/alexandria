import {
  Component,
  DOCUMENT,
  computed,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core'
import {RouterLink} from '@angular/router'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {IdeasService} from '../../../shared/services/ideas.service'
import {SheetService} from '../../../shared/services/sheet.service'
import type {VillageState} from '../../models/village-state'
import {supportsWebGl} from '../../scene/supports-web-gl'
import {VillageService} from '../../services/village.service'
import {VillageSceneComponent} from '../village-scene/village-scene.component'

@Component({
  selector: 'alx-village',
  imports: [
    IconComponent,
    PageFocusDirective,
    RouterLink,
    VillageSceneComponent
  ],
  templateUrl: './village.component.html',
  styleUrl: './village.component.scss',
  // The shell gives a screen with this class everything below the header.
  host: {class: 'alx-fills-screen'}
})
export class VillageComponent {
  private readonly villageService = inject(VillageService)
  private readonly sheets = inject(SheetService)
  private readonly lastCapturedId = inject(IdeasService).lastCapturedId
  private readonly canDraw = supportsWebGl(inject(DOCUMENT))
  protected readonly plan = signal<VillagePlan | undefined>(undefined)
  private readonly loadFailed = signal(false)
  protected readonly state = computed<VillageState>(() => {
    if (!this.canDraw) return 'no-3d-graphics'
    if (this.loadFailed()) return 'not-loaded'
    const plan = this.plan()
    if (plan === undefined) return 'loading'
    return plan.buildings.length === 0 ? 'first-use' : 'loaded'
  })

  constructor() {
    if (this.canDraw) void this.loadPlan()
    const capturedBefore = this.lastCapturedId()
    // The first Idea, captured over the empty Village, stands there at once.
    effect(() => {
      if (this.lastCapturedId() === capturedBefore) return
      if (untracked(this.state) === 'first-use') void this.loadPlan()
    })
  }

  protected openCapture(): void {
    void this.sheets.open('capture')
  }

  protected async loadPlan(): Promise<void> {
    this.loadFailed.set(false)
    try {
      this.plan.set(await this.villageService.readPlan())
    } catch {
      this.loadFailed.set(true)
    }
  }
}
