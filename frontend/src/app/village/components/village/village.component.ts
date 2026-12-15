import {Component, inject, signal} from '@angular/core'
import {RouterLink} from '@angular/router'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {VillageService} from '../../services/village.service'
import {VillageSceneComponent} from '../village-scene/village-scene.component'

@Component({
  selector: 'alx-village',
  imports: [RouterLink, VillageSceneComponent],
  templateUrl: './village.component.html',
  styleUrl: './village.component.scss'
})
export class VillageComponent {
  private readonly villageService = inject(VillageService)
  protected readonly plan = signal<VillagePlan | undefined>(undefined)
  protected readonly loadFailed = signal(false)

  constructor() {
    void this.loadPlan()
  }

  private async loadPlan(): Promise<void> {
    try {
      this.plan.set(await this.villageService.readPlan())
    } catch {
      this.loadFailed.set(true)
    }
  }
}
